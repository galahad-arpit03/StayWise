// Settings live in app.json. The public web build sits in a subfolder, so it passes that path in.
module.exports = ({ config }) => {
  const baseUrl = process.env.STAYWISE_WEB_BASE;
  return baseUrl ? { ...config, experiments: { ...config.experiments, baseUrl } } : config;
};
