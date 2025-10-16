const validateKeywords = (keywords) => {
    if (!Array.isArray(keywords) || keywords.length === 0) {
      throw new Error('Keywords must be a non-empty array');
    }
    
    if (keywords.length > 1000) {
      throw new Error('Maximum 1000 keywords allowed per batch');
    }
    
    return true;
  };
  
  const validateEmail = (email) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  };
  
  module.exports = {
    validateKeywords,
    validateEmail
  };