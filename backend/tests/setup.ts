// Tests never touch Amazon, Gemini or MySQL, so fixed values keep them independent of .env
Object.assign(process.env, {
  DB_HOST: 'unused',
  DB_USER: 'unused',
  DB_NAME: 'unused',
  GEMINI_API_KEY: 'unused',
  GEMINI_MODELS: 'model-a,model-b',
  AMAZON_MARKETPLACES: 'amazon.com,amazon.in',
  AMAZON_PROXY_TEMPLATE: '',
});
