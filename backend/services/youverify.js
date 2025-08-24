const axios = require('axios');
const logger = require('../utils/logger');

class YouverifyService {
  constructor() {
    this.apiKey = process.env.YOUVERIFY_API_KEY;
    this.baseURL = 'https://api.youverify.co/v2';
    
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Token': this.apiKey,
        'Content-Type': 'application/json'
      }
    });
  }

  // Verify BVN (Bank Verification Number)
  async verifyBvn(bvn, firstName, lastName, dateOfBirth, phoneNumber) {
    try {
      const response = await this.client.post('/identity/nigeria/bvn', {
        id: bvn,
        firstname: firstName,
        lastname: lastName,
        dob: dateOfBirth, // Format: YYYY-MM-DD
        phone: phoneNumber
      });

      logger.info('BVN verification initiated:', {
        bvn: bvn.substring(0, 3) + '*****' + bvn.substring(8),
        status: response.data.status
      });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Youverify BVN verification error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'BVN verification failed'
      };
    }
  }

  // Verify NIN (National Identification Number)
  async verifyNin(nin, firstName, lastName, dateOfBirth, phoneNumber) {
    try {
      const response = await this.client.post('/identity/nigeria/nin', {
        id: nin,
        firstname: firstName,
        lastname: lastName,
        dob: dateOfBirth,
        phone: phoneNumber
      });

      logger.info('NIN verification initiated:', {
        nin: nin.substring(0, 3) + '*****' + nin.substring(8),
        status: response.data.status
      });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Youverify NIN verification error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'NIN verification failed'
      };
    }
  }

  // Verify phone number
  async verifyPhoneNumber(phoneNumber) {
    try {
      const response = await this.client.post('/identity/nigeria/phone', {
        id: phoneNumber
      });

      logger.info('Phone verification initiated:', {
        phone: phoneNumber.substring(0, 4) + '*****' + phoneNumber.substring(9),
        status: response.data.status
      });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Youverify phone verification error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Phone verification failed'
      };
    }
  }

  // Verify email address
  async verifyEmail(email) {
    try {
      const response = await this.client.post('/identity/email', {
        id: email
      });

      logger.info('Email verification initiated:', {
        email,
        status: response.data.status
      });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Youverify email verification error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Email verification failed'
      };
    }
  }

  // Document verification (ID cards, passports, etc.)
  async verifyDocument(documentType, documentNumber, documentImage, documentCountry = 'NG') {
    try {
      const response = await this.client.post('/identity/document', {
        type: documentType, // 'drivers_license', 'passport', 'national_id', etc.
        number: documentNumber,
        image: documentImage, // Base64 encoded image
        country: documentCountry
      });

      logger.info('Document verification initiated:', {
        type: documentType,
        number: documentNumber.substring(0, 3) + '*****',
        status: response.data.status
      });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Youverify document verification error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Document verification failed'
      };
    }
  }

  // Face verification (liveness check)
  async verifyFace(selfieImage, idImage = null) {
    try {
      const payload = {
        selfie: selfieImage // Base64 encoded selfie
      };

      if (idImage) {
        payload.id_image = idImage; // Base64 encoded ID photo
      }

      const response = await this.client.post('/biometrics/face', payload);

      logger.info('Face verification initiated:', {
        hasIdImage: !!idImage,
        status: response.data.status
      });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Youverify face verification error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Face verification failed'
      };
    }
  }

  // Address verification
  async verifyAddress(address, city, state, country = 'NG') {
    try {
      const response = await this.client.post('/identity/address', {
        address,
        city,
        state,
        country
      });

      logger.info('Address verification initiated:', {
        city,
        state,
        country,
        status: response.data.status
      });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Youverify address verification error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Address verification failed'
      };
    }
  }

  // Get verification result
  async getVerificationResult(verificationId) {
    try {
      const response = await this.client.get(`/identity/result/${verificationId}`);

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Youverify result fetch error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to get verification result'
      };
    }
  }

  // Check verification status
  async checkVerificationStatus(verificationId) {
    try {
      const response = await this.client.get(`/identity/status/${verificationId}`);

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Youverify status check error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to check verification status'
      };
    }
  }

  // Comprehensive KYC verification
  async performFullKyc(userData) {
    try {
      const {
        bvn,
        nin,
        firstName,
        lastName,
        dateOfBirth,
        phoneNumber,
        email,
        documentType,
        documentNumber,
        documentImage,
        selfieImage,
        address,
        city,
        state
      } = userData;

      const verificationResults = {};

      // BVN verification
      if (bvn) {
        const bvnResult = await this.verifyBvn(bvn, firstName, lastName, dateOfBirth, phoneNumber);
        verificationResults.bvn = bvnResult;
      }

      // NIN verification
      if (nin) {
        const ninResult = await this.verifyNin(nin, firstName, lastName, dateOfBirth, phoneNumber);
        verificationResults.nin = ninResult;
      }

      // Phone verification
      if (phoneNumber) {
        const phoneResult = await this.verifyPhoneNumber(phoneNumber);
        verificationResults.phone = phoneResult;
      }

      // Email verification
      if (email) {
        const emailResult = await this.verifyEmail(email);
        verificationResults.email = emailResult;
      }

      // Document verification
      if (documentType && documentNumber && documentImage) {
        const documentResult = await this.verifyDocument(documentType, documentNumber, documentImage);
        verificationResults.document = documentResult;
      }

      // Face verification
      if (selfieImage) {
        const faceResult = await this.verifyFace(selfieImage, documentImage);
        verificationResults.face = faceResult;
      }

      // Address verification
      if (address && city && state) {
        const addressResult = await this.verifyAddress(address, city, state);
        verificationResults.address = addressResult;
      }

      logger.info('Full KYC verification completed:', {
        verificationsCount: Object.keys(verificationResults).length,
        email
      });

      return {
        success: true,
        data: verificationResults
      };
    } catch (error) {
      logger.error('Youverify full KYC error:', error);
      return {
        success: false,
        error: 'Full KYC verification failed'
      };
    }
  }

  // Get supported countries
  async getSupportedCountries() {
    try {
      const response = await this.client.get('/utils/countries');

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Youverify countries fetch error:', error.response?.data || error.message);
      return {
        success: false,
        error: 'Failed to get supported countries'
      };
    }
  }

  // Get supported document types
  async getSupportedDocuments(country = 'NG') {
    try {
      const response = await this.client.get(`/utils/documents/${country}`);

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Youverify documents fetch error:', error.response?.data || error.message);
      return {
        success: false,
        error: 'Failed to get supported documents'
      };
    }
  }
}

module.exports = new YouverifyService();
