const appConfig = require('./app.json').expo;

module.exports = () => {
  const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

  if (process.env.EAS_BUILD === 'true') {
    if (!apiUrl) {
      throw new Error(
        'Configure EXPO_PUBLIC_API_URL no ambiente EAS antes de gerar o aplicativo.',
      );
    }

    let parsedUrl;
    try {
      parsedUrl = new URL(apiUrl);
    } catch {
      throw new Error('EXPO_PUBLIC_API_URL precisa ser uma URL HTTPS válida.');
    }

    const hostname = parsedUrl.hostname.toLowerCase();
    const reservedDomain =
      hostname === 'localhost' ||
      hostname.endsWith('.localhost') ||
      ['.local', '.internal', '.lan', '.home', '.test', '.example', '.invalid']
        .some((suffix) => hostname.endsWith(suffix));
    const numericHost = /^[\d.]+$/.test(hostname) || hostname.startsWith('[');

    if (
      parsedUrl.protocol !== 'https:' ||
      hostname.split('.').length < 2 ||
      reservedDomain ||
      numericHost ||
      parsedUrl.username ||
      parsedUrl.password ||
      parsedUrl.search ||
      parsedUrl.hash
    ) {
      throw new Error(
        'O aplicativo publicado exige uma API HTTPS com domínio público; endereços locais não funcionam em outras redes.',
      );
    }
  }

  return appConfig;
};
