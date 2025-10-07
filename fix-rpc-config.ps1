# PowerShell script to fix RPC configuration in .env file
Write-Host "🔧 Fixing RPC configuration in .env file..." -ForegroundColor Green

# Read the current .env file
$envContent = Get-Content .env

# Create new content with corrected RPC URLs
$newEnvContent = @()
$inBlockchainSection = $false
$blockchainSectionFixed = $false

foreach ($line in $envContent) {
    if ($line -match "# BLOCKCHAIN CONFIGURATION") {
        $inBlockchainSection = $true
        $newEnvContent += $line
        continue
    }
    
    if ($inBlockchainSection -and $line -match "^# [A-Z]") {
        # End of blockchain section
        $inBlockchainSection = $false
        $blockchainSectionFixed = $true
        $newEnvContent += $line
        continue
    }
    
    if ($inBlockchainSection -and -not $blockchainSectionFixed) {
        # Skip the old blockchain configuration
        if ($line -match "^ETHEREUM_RPC_URL=" -or 
            $line -match "^BSC_RPC_URL=" -or 
            $line -match "^POLYGON_RPC_URL=" -or 
            $line -match "^ARBITRUM_RPC_URL=" -or 
            $line -match "^OPTIMISM_RPC_URL=" -or 
            $line -match "^BASE_RPC_URL=" -or 
            $line -match "^LINEA_RPC_URL=" -or 
            $line -match "^AVALANCHE_RPC_URL=" -or 
            $line -match "^CELO_RPC_URL=" -or 
            $line -match "^ZKSYNC_RPC_URL=" -or 
            $line -match "^MANTLE_RPC_URL=" -or 
            $line -match "^OPBNB_RPC_URL=" -or 
            $line -match "^SCROLL_RPC_URL=" -or 
            $line -match "^SEI_RPC_URL=" -or 
            $line -match "^SWELLCHAIN_RPC_URL=" -or 
            $line -match "^UNICHAIN_RPC_URL=") {
            continue
        }
    }
    
    # Add the line to new content
    $newEnvContent += $line
    
    # Insert corrected blockchain configuration after the blockchain section header
    if ($line -match "# BLOCKCHAIN CONFIGURATION" -and -not $blockchainSectionFixed) {
        $newEnvContent += ""
        $newEnvContent += "# Ethereum Mainnet (Infura)"
        $newEnvContent += "ETHEREUM_RPC_URL=https://mainnet.infura.io/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "ETHEREUM_WS_URL=wss://mainnet.infura.io/ws/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "ETHEREUM_NETWORK_ID=1"
        $newEnvContent += ""
        $newEnvContent += "# Binance Smart Chain (Infura)"
        $newEnvContent += "BSC_RPC_URL=https://bsc-mainnet.infura.io/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "BSC_WS_URL=wss://bsc-mainnet.infura.io/ws/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "BSC_NETWORK_ID=56"
        $newEnvContent += ""
        $newEnvContent += "# Polygon (Infura)"
        $newEnvContent += "POLYGON_RPC_URL=https://polygon-mainnet.infura.io/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "POLYGON_WS_URL=wss://polygon-mainnet.infura.io/ws/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "POLYGON_NETWORK_ID=137"
        $newEnvContent += ""
        $newEnvContent += "# Arbitrum (Infura)"
        $newEnvContent += "ARBITRUM_RPC_URL=https://arbitrum-mainnet.infura.io/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "ARBITRUM_WS_URL=wss://arbitrum-mainnet.infura.io/ws/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "ARBITRUM_NETWORK_ID=42161"
        $newEnvContent += ""
        $newEnvContent += "# Optimism (Infura)"
        $newEnvContent += "OPTIMISM_RPC_URL=https://optimism-mainnet.infura.io/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "OPTIMISM_WS_URL=wss://optimism-mainnet.infura.io/ws/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "OPTIMISM_NETWORK_ID=10"
        $newEnvContent += ""
        $newEnvContent += "# Base (Infura)"
        $newEnvContent += "BASE_RPC_URL=https://base-mainnet.infura.io/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "BASE_WS_URL=wss://base-mainnet.infura.io/ws/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "BASE_NETWORK_ID=8453"
        $newEnvContent += ""
        $newEnvContent += "# Linea (Infura)"
        $newEnvContent += "LINEA_RPC_URL=https://linea-mainnet.infura.io/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "LINEA_WS_URL=wss://linea-mainnet.infura.io/ws/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "LINEA_NETWORK_ID=59144"
        $newEnvContent += ""
        $newEnvContent += "# Avalanche (Infura)"
        $newEnvContent += "AVALANCHE_RPC_URL=https://avalanche-mainnet.infura.io/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "AVALANCHE_WS_URL=wss://avalanche-mainnet.infura.io/ws/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "AVALANCHE_NETWORK_ID=43114"
        $newEnvContent += ""
        $newEnvContent += "# Celo (Infura)"
        $newEnvContent += "CELO_RPC_URL=https://celo-mainnet.infura.io/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "CELO_WS_URL=wss://celo-mainnet.infura.io/ws/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "CELO_NETWORK_ID=42220"
        $newEnvContent += ""
        $newEnvContent += "# zkSync (Infura)"
        $newEnvContent += "ZKSYNC_RPC_URL=https://zksync-mainnet.infura.io/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "ZKSYNC_WS_URL=wss://zksync-mainnet.infura.io/ws/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "ZKSYNC_NETWORK_ID=324"
        $newEnvContent += ""
        $newEnvContent += "# Mantle (Infura)"
        $newEnvContent += "MANTLE_RPC_URL=https://mantle-mainnet.infura.io/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "MANTLE_WS_URL=wss://mantle-mainnet.infura.io/ws/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "MANTLE_NETWORK_ID=5000"
        $newEnvContent += ""
        $newEnvContent += "# opBNB (Infura)"
        $newEnvContent += "OPBNB_RPC_URL=https://opbnb-mainnet.infura.io/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "OPBNB_WS_URL=wss://opbnb-mainnet.infura.io/ws/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "OPBNB_NETWORK_ID=204"
        $newEnvContent += ""
        $newEnvContent += "# Scroll (Infura)"
        $newEnvContent += "SCROLL_RPC_URL=https://scroll-mainnet.infura.io/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "SCROLL_WS_URL=wss://scroll-mainnet.infura.io/ws/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "SCROLL_NETWORK_ID=534352"
        $newEnvContent += ""
        $newEnvContent += "# Sei (Infura)"
        $newEnvContent += "SEI_RPC_URL=https://sei-mainnet.infura.io/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "SEI_WS_URL=wss://sei-mainnet.infura.io/ws/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "SEI_NETWORK_ID=713715"
        $newEnvContent += ""
        $newEnvContent += "# Swellchain (Infura)"
        $newEnvContent += "SWELLCHAIN_RPC_URL=https://swellchain-mainnet.infura.io/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "SWELLCHAIN_WS_URL=wss://swellchain-mainnet.infura.io/ws/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "SWELLCHAIN_NETWORK_ID=73772"
        $newEnvContent += ""
        $newEnvContent += "# Unichain (Infura)"
        $newEnvContent += "UNICHAIN_RPC_URL=https://unichain-mainnet.infura.io/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "UNICHAIN_WS_URL=wss://unichain-mainnet.infura.io/ws/v3/2acd1266d5f74c5b878c5ef99703f8fb"
        $newEnvContent += "UNICHAIN_NETWORK_ID=1503"
        $newEnvContent += ""
        $newEnvContent += "# TRON Network"
        $newEnvContent += "TRON_RPC_URL=https://api.trongrid.io"
        $newEnvContent += "TRON_NETWORK_ID=1"
        $newEnvContent += ""
        $newEnvContent += "# Bitcoin Network (BlockCypher - Free Tier)"
        $newEnvContent += "BITCOIN_RPC_URL=https://api.blockcypher.com/v1/btc/main"
        $newEnvContent += "BITCOIN_NETWORK=mainnet"
        $newEnvContent += ""
        $newEnvContent += "# Solana Network (Public endpoint)"
        $newEnvContent += "SOLANA_RPC_URL=https://api.mainnet-beta.solana.com"
        $newEnvContent += "SOLANA_WS_URL=wss://api.mainnet-beta.solana.com"
        $newEnvContent += "SOLANA_NETWORK_ID=mainnet-beta"
        $newEnvContent += ""
        $blockchainSectionFixed = $true
    }
}

# Write the updated content to .env
$newEnvContent | Out-File -FilePath .env -Encoding UTF8

Write-Host "✅ RPC configuration updated successfully!" -ForegroundColor Green
Write-Host "🔧 All blockchain endpoints now use Infura with your API key" -ForegroundColor Cyan
Write-Host "🚀 Ready to restart the backend server" -ForegroundColor Yellow

