// Test de charge OliveConnect : 100 utilisateurs simultanés, objectif du plan = carte en moins de 10 s.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE_URL || 'https://host.docker.internal';

export const options = {
  insecureSkipTLSVerify: true, // certificat auto-signé
  scenarios: {
    charge: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '10s', target: 100 },
        { duration: '30s', target: 100 },
        { duration: '5s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{kind:front}': ['p(95)<3000'],
    'http_req_duration{kind:carte_cache}': ['p(95)<10000'],
    'http_req_duration{kind:carte_sans_cache}': ['p(95)<10000'],
  },
};

export default function () {
  const front = http.get(`${BASE}/`, { tags: { kind: 'front' } });
  check(front, { 'frontend 200': (r) => r.status === 200 });

  const cached = http.get(`${BASE}/api/public/carte`, { tags: { kind: 'carte_cache' } });
  check(cached, { 'carte (cache Nginx) 200': (r) => r.status === 200 });

  // paramètre unique : contourne le cache Nginx et interroge réellement l'API + MongoDB
  const fresh = http.get(`${BASE}/api/public/carte?nocache=${__VU}-${__ITER}`, { tags: { kind: 'carte_sans_cache' } });
  check(fresh, { 'carte (sans cache) 200': (r) => r.status === 200 });

  sleep(0.5);
}
