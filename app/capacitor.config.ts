import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.inspecta.app',
  appName: 'InspectaApp',
  webDir: 'www',
  server: {
    // El backend corre en la red local por HTTP; con esquema "http" el WebView
    // no bloquea las peticiones como contenido mixto.
    androidScheme: 'http',
    cleartext: true,
  },
};

export default config;
