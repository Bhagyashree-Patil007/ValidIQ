const {
  AnalyticsRequestError,
  getFounderAnalyticsData,
} = require("../services/analyticsService");

const getFounderAnalytics = async (req, res, next) => {
  try {
    const analytics = await getFounderAnalyticsData(req.user.id, req.query);
    return res.status(200).json(analytics);
  } catch (error) {
    if (error instanceof AnalyticsRequestError) {
      return res.status(error.statusCode).json({
        code: error.code,
        message: error.message,
      });
    }

    return next(error);
  }
};

module.exports = { getFounderAnalytics };
