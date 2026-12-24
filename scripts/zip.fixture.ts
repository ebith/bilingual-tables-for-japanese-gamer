import { crc32, deflateRawSync } from 'node:zlib'

export type ZipFixtureEntry = {
  name: string
  data: string
  compress?: boolean
}

export function createZip(entries: ZipFixtureEntry[], options: { zip64?: boolean } = {}): Buffer {
  const zip64 = options.zip64 ?? false
  const localParts: Buffer[] = []
  const centralParts: Buffer[] = []
  let offset = 0

  for (const entry of entries) {
    const name = Buffer.from(entry.name, 'utf8')
    const raw = Buffer.from(entry.data, 'utf8')
    const compress = entry.compress ?? true
    const compressed = compress ? deflateRawSync(raw) : raw
    const method = compress ? 8 : 0
    const checksum = crc32(raw)

    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(method, 8)
    local.writeUInt32LE(checksum, 14)
    local.writeUInt32LE(compressed.length, 18)
    local.writeUInt32LE(raw.length, 22)
    local.writeUInt16LE(name.length, 26)
    localParts.push(local, name, compressed)

    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(method, 10)
    central.writeUInt32LE(checksum, 16)
    central.writeUInt32LE(zip64 ? 0xffffffff : compressed.length, 20)
    central.writeUInt32LE(zip64 ? 0xffffffff : raw.length, 24)
    central.writeUInt16LE(name.length, 28)
    central.writeUInt16LE(zip64 ? 28 : 0, 30)
    central.writeUInt32LE(zip64 ? 0xffffffff : offset, 42)
    centralParts.push(central, name)

    if (zip64) {
      const extra = Buffer.alloc(28)
      extra.writeUInt16LE(0x0001, 0)
      extra.writeUInt16LE(24, 2)
      extra.writeBigUInt64LE(BigInt(raw.length), 4)
      extra.writeBigUInt64LE(BigInt(compressed.length), 12)
      extra.writeBigUInt64LE(BigInt(offset), 20)
      centralParts.push(extra)
    }

    offset += local.length + name.length + compressed.length
  }

  const centralDirectory = Buffer.concat(centralParts)
  const centralOffset = offset

  if (!zip64) {
    const eocd = Buffer.alloc(22)
    eocd.writeUInt32LE(0x06054b50, 0)
    eocd.writeUInt16LE(entries.length, 8)
    eocd.writeUInt16LE(entries.length, 10)
    eocd.writeUInt32LE(centralDirectory.length, 12)
    eocd.writeUInt32LE(centralOffset, 16)
    return Buffer.concat([...localParts, centralDirectory, eocd])
  }

  const eocd64 = Buffer.alloc(56)
  eocd64.writeUInt32LE(0x06064b50, 0)
  eocd64.writeBigUInt64LE(44n, 4)
  eocd64.writeUInt16LE(45, 12)
  eocd64.writeUInt16LE(45, 14)
  eocd64.writeBigUInt64LE(BigInt(entries.length), 24)
  eocd64.writeBigUInt64LE(BigInt(entries.length), 32)
  eocd64.writeBigUInt64LE(BigInt(centralDirectory.length), 40)
  eocd64.writeBigUInt64LE(BigInt(centralOffset), 48)

  const locator = Buffer.alloc(20)
  locator.writeUInt32LE(0x07064b50, 0)
  locator.writeBigUInt64LE(BigInt(centralOffset + centralDirectory.length), 8)
  locator.writeUInt32LE(1, 16)

  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(0xffff, 8)
  eocd.writeUInt16LE(0xffff, 10)
  eocd.writeUInt32LE(0xffffffff, 12)
  eocd.writeUInt32LE(0xffffffff, 16)

  return Buffer.concat([...localParts, centralDirectory, eocd64, locator, eocd])
}
