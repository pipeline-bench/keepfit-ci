/** /api/steps – daily step entries, calorie preview and summary. */
const { BaseService } = require('./BaseService');

class StepsService extends BaseService {
  list(days) {
    return this.get(this.path('steps'), days ? { params: { days } } : {});
  }

  /** Creates the entry for that date, or replaces it if the date already exists. */
  log(date, steps, note = '') {
    return this.post(this.path('steps'), { date, steps, note });
  }

  remove(id) {
    return this.delete(this.path('stepEntry', { id }));
  }

  preview(steps) {
    return this.get(this.path('stepsPreview'), { params: { steps } });
  }

  summary() {
    return this.get(this.path('stepsSummary'));
  }
}

module.exports = { StepsService };
