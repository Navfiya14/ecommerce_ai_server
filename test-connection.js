/**
 * MongoDB Connection Test Script
 * Diagnoses connection issues with MongoDB Atlas
 */

require('dotenv').config();
const mongoose = require('mongoose');

const testConnection = async () => {
  console.log('Testing MongoDB Connection...\n');
  console.log('Connection String:', process.env.MONGODB_URI?.replace(/:([^@]+)@/, ':****@'));
  console.log('Database Name:', process.env.DB_NAME);
  console.log('');

  // Test 1: DNS Resolution
  console.log('Test 1: Checking DNS resolution...');
  const { exec } = require('child_process');
  
  exec('nslookup cluster0.1s5xmj3.mongodb.net', (error, stdout) => {
    if (error) {
      console.log('DNS Lookup failed:', error.message);
    } else {
      console.log('DNS Lookup result:', stdout.includes('Address') ? 'OK' : 'Failed');
    }
  });

  // Test 2: Try connection with different options
  console.log('\nTest 2: Attempting MongoDB connection...');
  
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: process.env.DB_NAME || 'ecommerseai',
      serverSelectionTimeoutMS: 30000,
      socketTimeoutMS: 45000,
      retryWrites: true,
      w: 'majority',
      // Additional options for troubleshooting
      family: 4, // Force IPv4
      tls: true,
      tlsAllowInvalidCertificates: false
    });

    console.log('✅ Connection successful!');
    console.log('Host:', mongoose.connection.host);
    console.log('Database:', mongoose.connection.name);
    
    // Test a simple operation
    const adminDb = mongoose.connection.db.admin();
    const result = await adminDb.ping();
    console.log('Ping result:', result ? 'OK' : 'Failed');
    
    await mongoose.connection.close();
    console.log('\n✅ All tests passed!');
    process.exit(0);
    
  } catch (error) {
    console.error('\n❌ Connection failed!');
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Error code:', error.code);
    
    if (error.message.includes('ECONNREFUSED')) {
      console.log('\n⚠️  Possible causes:');
      console.log('1. Your IP is not whitelisted in MongoDB Atlas Network Access');
      console.log('2. Database user credentials are incorrect');
      console.log('3. Cluster is paused or deleted');
      console.log('4. Firewall blocking connection');
    }
    
    process.exit(1);
  }
};

testConnection();
