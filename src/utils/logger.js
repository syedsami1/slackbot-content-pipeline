const logger = {
    info: (msg, data = {}) => {
      console.log(`[INFO] ${new Date().toISOString()} - ${msg}`, data);
    },
    error: (msg, error = {}) => {
      console.error(`[ERROR] ${new Date().toISOString()} - ${msg}`, error);
    },
    warn: (msg, data = {}) => {
      console.warn(`[WARN] ${new Date().toISOString()} - ${msg}`, data);
    },
    debug: (msg, data = {}) => {
      if (process.env.NODE_ENV !== 'production') {
        console.debug(`[DEBUG] ${new Date().toISOString()} - ${msg}`, data);
      }
    }
  };
  
  module.exports = logger;