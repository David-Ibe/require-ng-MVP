const { ethers } = require('ethers');

async function checkBNBBalance() {
  const address = '0x8302f011aeFfF69e754D895912D40e048dc6D4b2';
  
  try {
    // Initialize BSC provider
    const bscProvider = new ethers.JsonRpcProvider('https://bsc-dataseed1.binance.org/');
    
    console.log(`🔍 Checking BNB balance for address: ${address}`);
    
    // Check if address is valid
    const isValidAddress = ethers.isAddress(address);
    console.log(`✅ Address valid: ${isValidAddress}`);
    
    if (isValidAddress) {
      // Get BNB balance
      const balance = await bscProvider.getBalance(address);
      const formattedBalance = ethers.formatEther(balance);
      
      console.log(`💰 BNB Balance: ${formattedBalance} BNB`);
      
      // Get transaction count (nonce)
      const nonce = await bscProvider.getTransactionCount(address);
      console.log(`📊 Transaction count: ${nonce}`);
      
      // Get latest block to check if network is responsive
      const latestBlock = await bscProvider.getBlockNumber();
      console.log(`📦 Latest block: ${latestBlock}`);
      
    } else {
      console.log('❌ Invalid address format');
    }
    
  } catch (error) {
    console.error('❌ Error checking balance:', error.message);
  }
}

// Run the check
checkBNBBalance();
