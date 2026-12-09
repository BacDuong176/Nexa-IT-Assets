const isClient = process.env.ITAM_MODE === 'client';
if (isClient) {
  require('./main-client.js');
} else {
  require('./main-server.js');
}

