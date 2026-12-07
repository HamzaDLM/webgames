import { networkInterfaces } from 'node:os'

try {
  const addresses = Object.values(networkInterfaces()).flat().filter(address => address && address.family === 'IPv4' && !address.internal)
  if (!addresses.length) {
    console.log('No network address found. Connect the laptop to your phone hotspot, then try again.')
    process.exitCode = 1
  }
  for (const address of addresses) {
    console.log(`Phone: http://${address.address}:3000/examples`)
  }
  console.log('Keep npm run dev running. Your phone must be on the same network or provide the hotspot.')
} catch {
  console.error('This environment cannot read network interfaces. Run npm run phone in your laptop terminal.')
  process.exitCode = 1
}
