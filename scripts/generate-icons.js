const fs = require('fs');
const path = require('path');

// Minimal valid PNG file (1x1 red pixel) as base64
// We'll create simple colored placeholder icons
const createMinimalPng = (r, g, b) => {
  // PNG file structure for a simple 8x8 solid color image
  // This creates a valid PNG that Overwolf will accept

  // PNG signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk (image header)
  const width = 256;
  const height = 256;
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);   // width
  ihdrData.writeUInt32BE(height, 4);  // height
  ihdrData.writeUInt8(8, 8);          // bit depth
  ihdrData.writeUInt8(2, 9);          // color type (RGB)
  ihdrData.writeUInt8(0, 10);         // compression
  ihdrData.writeUInt8(0, 11);         // filter
  ihdrData.writeUInt8(0, 12);         // interlace

  const ihdrCrc = crc32(Buffer.concat([Buffer.from('IHDR'), ihdrData]));
  const ihdrChunk = Buffer.concat([
    Buffer.from([0, 0, 0, 13]), // length
    Buffer.from('IHDR'),
    ihdrData,
    uint32ToBuffer(ihdrCrc)
  ]);

  // IDAT chunk (image data)
  // Create raw image data (filter byte + RGB for each pixel per row)
  const rawData = [];
  for (let y = 0; y < height; y++) {
    rawData.push(0); // filter byte (none)
    for (let x = 0; x < width; x++) {
      rawData.push(r, g, b);
    }
  }

  const zlib = require('zlib');
  const compressed = zlib.deflateSync(Buffer.from(rawData));

  const idatCrc = crc32(Buffer.concat([Buffer.from('IDAT'), compressed]));
  const idatChunk = Buffer.concat([
    uint32ToBuffer(compressed.length),
    Buffer.from('IDAT'),
    compressed,
    uint32ToBuffer(idatCrc)
  ]);

  // IEND chunk
  const iendCrc = crc32(Buffer.from('IEND'));
  const iendChunk = Buffer.concat([
    Buffer.from([0, 0, 0, 0]),
    Buffer.from('IEND'),
    uint32ToBuffer(iendCrc)
  ]);

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
};

function uint32ToBuffer(value) {
  const buf = Buffer.alloc(4);
  buf.writeUInt32BE(value >>> 0, 0);
  return buf;
}

// CRC32 implementation for PNG
function crc32(data) {
  let crc = 0xFFFFFFFF;
  const table = makeCrcTable();

  for (let i = 0; i < data.length; i++) {
    crc = table[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8);
  }

  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function makeCrcTable() {
  const table = new Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      if (c & 1) {
        c = 0xEDB88320 ^ (c >>> 1);
      } else {
        c = c >>> 1;
      }
    }
    table[n] = c >>> 0;
  }
  return table;
}

// Create icons directory if it doesn't exist
const iconsDir = path.join(__dirname, '..', 'public', 'icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// Generate color icon (red/pink - matches the accent color #e94560)
const colorIcon = createMinimalPng(233, 69, 96);
fs.writeFileSync(path.join(iconsDir, 'icon.png'), colorIcon);
console.log('Created icon.png');

// Generate grayscale icon
const grayIcon = createMinimalPng(128, 128, 128);
fs.writeFileSync(path.join(iconsDir, 'icon_gray.png'), grayIcon);
console.log('Created icon_gray.png');

// For launcher.ico, we'll just copy the PNG for now
// (Overwolf often accepts PNG for ico as well, or we skip it)
fs.writeFileSync(path.join(iconsDir, 'launcher.ico'), colorIcon);
console.log('Created launcher.ico (PNG format)');

console.log('\nPlaceholder icons created successfully!');
console.log('Note: Replace these with proper icons for production.');
