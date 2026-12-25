const { Setting } = require('./models');
exports.wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
exports.getSetting = async key => (await Setting.findOne({ key }))?.value;
exports.setSetting = (key, value) => Setting.findOneAndUpdate({ key }, { value }, { upsert: true, new: true });
