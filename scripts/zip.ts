import { closeSync, fstatSync, openSync, readSync } from 'node:fs'
import { inflateRawSync } from 'node:zlib'

export type ZipEntry = {
  name: string
  method: number
  compressedSize: number
  uncompressedSize: number
  localHeaderOffset: number
}

export type ZipArchive = {
  entries: readonly ZipEntry[]
  read(entry: ZipEntry): Buffer
  close(): void
}

const EOCD_SIGNATURE = 0x06054b50
const ZIP64_EOCD_SIGNATURE = 0x06064b50
const ZIP64_LOCATOR_SIGNATURE = 0x07064b50
const CENTRAL_SIGNATURE = 0x02014b50
const LOCAL_SIGNATURE = 0x04034b50
const ZIP64_EXTRA_ID = 0x0001
const UINT32_MAX = 0xffffffff

function readExactly(fd: number, length: number, position: number): Buffer {
  const buffer = Buffer.alloc(length)
  let offset = 0
  while (offset < length) {
    const bytesRead = readSync(fd, buffer, offset, length - offset, position + offset)
    if (bytesRead === 0) throw new Error(`Unexpected end of file at offset ${position + offset}`)
    offset += bytesRead
  }
  return buffer
}

export function openZip(filePath: string): ZipArchive {
  const fd = openSync(filePath, 'r')

  try {
    const fileSize = fstatSync(fd).size
    const tailLength = Math.min(fileSize, 65_557)
    const tail = readExactly(fd, tailLength, fileSize - tailLength)

    let eocdOffsetInTail = -1
    for (let offset = tail.length - 22; offset >= 0; offset--) {
      if (tail.readUInt32LE(offset) === EOCD_SIGNATURE) {
        eocdOffsetInTail = offset
        break
      }
    }
    if (eocdOffsetInTail === -1) throw new Error(`${filePath}: ZIP end of central directory was not found`)

    const eocdOffset = fileSize - tailLength + eocdOffsetInTail
    let entryCount = tail.readUInt16LE(eocdOffsetInTail + 10)
    let centralSize = tail.readUInt32LE(eocdOffsetInTail + 12)
    let centralOffset = tail.readUInt32LE(eocdOffsetInTail + 16)

    if (entryCount === 0xffff || centralSize === UINT32_MAX || centralOffset === UINT32_MAX) {
      const locator = readExactly(fd, 20, eocdOffset - 20)
      if (locator.readUInt32LE(0) !== ZIP64_LOCATOR_SIGNATURE) {
        throw new Error(`${filePath}: ZIP64 end of central directory locator was not found`)
      }
      const eocd64Offset = Number(locator.readBigUInt64LE(8))
      const eocd64 = readExactly(fd, 56, eocd64Offset)
      if (eocd64.readUInt32LE(0) !== ZIP64_EOCD_SIGNATURE) {
        throw new Error(`${filePath}: ZIP64 end of central directory was not found`)
      }
      entryCount = Number(eocd64.readBigUInt64LE(32))
      centralSize = Number(eocd64.readBigUInt64LE(40))
      centralOffset = Number(eocd64.readBigUInt64LE(48))
    }

    const central = readExactly(fd, centralSize, centralOffset)
    const entries: ZipEntry[] = []
    let offset = 0

    for (let index = 0; index < entryCount; index++) {
      if (offset + 46 > central.length || central.readUInt32LE(offset) !== CENTRAL_SIGNATURE) {
        throw new Error(`${filePath}: invalid central directory entry at offset ${centralOffset + offset}`)
      }
      const method = central.readUInt16LE(offset + 10)
      let compressedSize = central.readUInt32LE(offset + 20)
      let uncompressedSize = central.readUInt32LE(offset + 24)
      const nameLength = central.readUInt16LE(offset + 28)
      const extraLength = central.readUInt16LE(offset + 30)
      const commentLength = central.readUInt16LE(offset + 32)
      let localHeaderOffset = central.readUInt32LE(offset + 42)
      const nameStart = offset + 46
      const extraStart = nameStart + nameLength
      const nextOffset = extraStart + extraLength + commentLength
      if (nextOffset > central.length) {
        throw new Error(`${filePath}: truncated central directory entry at offset ${centralOffset + offset}`)
      }
      const name = central.toString('utf8', nameStart, extraStart)

      if (compressedSize === UINT32_MAX || uncompressedSize === UINT32_MAX || localHeaderOffset === UINT32_MAX) {
        let extraOffset = extraStart
        const extraEnd = extraStart + extraLength
        let found = false
        while (extraOffset + 4 <= extraEnd) {
          const headerId = central.readUInt16LE(extraOffset)
          const dataSize = central.readUInt16LE(extraOffset + 2)
          extraOffset += 4
          if (headerId === ZIP64_EXTRA_ID) {
            let fieldOffset = extraOffset
            const fieldEnd = extraOffset + dataSize
            if (uncompressedSize === UINT32_MAX) {
              if (fieldOffset + 8 > fieldEnd) throw new Error(`${filePath}: truncated ZIP64 extra field for ${name}`)
              uncompressedSize = Number(central.readBigUInt64LE(fieldOffset))
              fieldOffset += 8
            }
            if (compressedSize === UINT32_MAX) {
              if (fieldOffset + 8 > fieldEnd) throw new Error(`${filePath}: truncated ZIP64 extra field for ${name}`)
              compressedSize = Number(central.readBigUInt64LE(fieldOffset))
              fieldOffset += 8
            }
            if (localHeaderOffset === UINT32_MAX) {
              if (fieldOffset + 8 > fieldEnd) throw new Error(`${filePath}: truncated ZIP64 extra field for ${name}`)
              localHeaderOffset = Number(central.readBigUInt64LE(fieldOffset))
            }
            found = true
            break
          }
          extraOffset += dataSize
        }
        if (!found) throw new Error(`${filePath}: ZIP64 extra field is missing for ${name}`)
      }

      entries.push({ name, method, compressedSize, uncompressedSize, localHeaderOffset })
      offset = nextOffset
    }

    return {
      entries,
      read(entry) {
        const local = readExactly(fd, 30, entry.localHeaderOffset)
        if (local.readUInt32LE(0) !== LOCAL_SIGNATURE) {
          throw new Error(`${filePath}: invalid local header for ${entry.name}`)
        }
        const nameLength = local.readUInt16LE(26)
        const extraLength = local.readUInt16LE(28)
        const dataOffset = entry.localHeaderOffset + 30 + nameLength + extraLength
        const compressed = readExactly(fd, entry.compressedSize, dataOffset)
        if (entry.method === 0) return compressed
        if (entry.method === 8) return inflateRawSync(compressed)
        throw new Error(`${filePath}: unsupported compression method ${entry.method} for ${entry.name}`)
      },
      close() {
        closeSync(fd)
      },
    }
  } catch (error) {
    closeSync(fd)
    throw error
  }
}
