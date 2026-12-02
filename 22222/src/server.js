const createApp = require('./index');
const { port, host } = require('./config');
createApp().listen(port, host, () => console.log('http://' + host + ':' + port));
