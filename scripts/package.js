const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

/**
 * Package the built application into an OPK file
 * OPK files are just ZIP files with a different extension
 */
async function packageApp() {
  const distPath = path.resolve(__dirname, '../dist');
  const outputPath = path.resolve(__dirname, '../BaronTactics.opk');

  // Check if dist folder exists
  if (!fs.existsSync(distPath)) {
    console.error('Error: dist folder does not exist. Run "npm run build" first.');
    process.exit(1);
  }

  // Remove existing OPK if it exists
  if (fs.existsSync(outputPath)) {
    fs.unlinkSync(outputPath);
    console.log('Removed existing OPK file');
  }

  // Create ZIP file (OPK is just a renamed ZIP)
  try {
    // Use PowerShell on Windows to create the ZIP
    const command = `powershell -Command "Compress-Archive -Path '${distPath}\\*' -DestinationPath '${outputPath.replace('.opk', '.zip')}' -Force"`;
    execSync(command);

    // Rename .zip to .opk
    const zipPath = outputPath.replace('.opk', '.zip');
    if (fs.existsSync(zipPath)) {
      fs.renameSync(zipPath, outputPath);
    }

    console.log(`\nPackage created successfully: ${outputPath}`);
    console.log('\nTo install:');
    console.log('1. Open Overwolf');
    console.log('2. Go to Settings > Support > Development options');
    console.log('3. Click "Load unpacked extension" and select the dist folder');
    console.log('   OR double-click the OPK file to install');
  } catch (error) {
    console.error('Error creating package:', error.message);
    process.exit(1);
  }
}

packageApp();
