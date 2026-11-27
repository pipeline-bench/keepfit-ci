/** /api/diet-plans – diet programs and their breakfast / lunch / dinner meals. */
const { BaseService } = require('./BaseService');

class DietPlanService extends BaseService {
  list() {
    return this.get(this.path('dietPlans'));
  }

  create(plan) {
    return this.post(this.path('dietPlans'), plan);
  }

  read(id) {
    return this.get(this.path('dietPlan', { id }));
  }

  update(id, data) {
    return this.patch(this.path('dietPlan', { id }), data);
  }

  remove(id) {
    return this.delete(this.path('dietPlan', { id }));
  }

  addMeal(planId, meal) {
    return this.post(this.path('meals', { id: planId }), meal);
  }

  updateMeal(planId, mealId, data) {
    return this.patch(this.path('meal', { id: planId, mealId }), data);
  }

  removeMeal(planId, mealId) {
    return this.delete(this.path('meal', { id: planId, mealId }));
  }

  /** Creates a plan and returns its JSON body. Throws on failure. */
  async createAndGet(plan) {
    const res = await this.create(plan);
    if (res.status() !== 201) throw new Error(`Create plan failed: ${res.status()} ${await res.text()}`);
    return res.json();
  }
}

module.exports = { DietPlanService };
