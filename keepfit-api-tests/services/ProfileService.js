/** /api/profile – body details and the public BMI / calorie calculator. */
const { BaseService } = require('./BaseService');

class ProfileService extends BaseService {
  getProfile() {
    return this.get(this.path('profile'));
  }

  update(data) {
    return this.put(this.path('profile'), data);
  }

  /** Public endpoint: BMI, BMR, TDEE and daily calorie target. */
  metrics(data) {
    return this.post(this.path('metrics'), data);
  }
}

module.exports = { ProfileService };
