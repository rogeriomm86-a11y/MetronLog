export type LocalCity = {
  name: string;
  uf: string;
  state: string;
  lat: number;
  lon: number;
};

/**
 * Base local de municípios usada como reserva instantânea do autocomplete
 * (também entra primeiro na lista de sugestões). Coordenadas aproximadas
 * do centro urbano.
 */
export const LOCAL_CITIES: LocalCity[] = [
  { name: "São Paulo", uf: "SP", state: "São Paulo", lat: -23.55, lon: -46.63 },
  { name: "Campinas", uf: "SP", state: "São Paulo", lat: -22.91, lon: -47.06 },
  { name: "Santos", uf: "SP", state: "São Paulo", lat: -23.96, lon: -46.33 },
  { name: "Ribeirão Preto", uf: "SP", state: "São Paulo", lat: -21.18, lon: -47.81 },
  { name: "Sorocaba", uf: "SP", state: "São Paulo", lat: -23.5, lon: -47.46 },
  { name: "São José dos Campos", uf: "SP", state: "São Paulo", lat: -23.22, lon: -45.9 },
  { name: "Bauru", uf: "SP", state: "São Paulo", lat: -22.31, lon: -49.06 },
  { name: "São José do Rio Preto", uf: "SP", state: "São Paulo", lat: -20.82, lon: -49.38 },
  { name: "Araraquara", uf: "SP", state: "São Paulo", lat: -21.79, lon: -48.18 },
  { name: "Piracicaba", uf: "SP", state: "São Paulo", lat: -22.73, lon: -47.65 },
  { name: "Presidente Prudente", uf: "SP", state: "São Paulo", lat: -22.13, lon: -51.39 },
  { name: "Marília", uf: "SP", state: "São Paulo", lat: -22.21, lon: -49.95 },
  { name: "Rio de Janeiro", uf: "RJ", state: "Rio de Janeiro", lat: -22.91, lon: -43.17 },
  { name: "Campos dos Goytacazes", uf: "RJ", state: "Rio de Janeiro", lat: -21.75, lon: -41.33 },
  { name: "Volta Redonda", uf: "RJ", state: "Rio de Janeiro", lat: -22.52, lon: -44.1 },
  { name: "Duque de Caxias", uf: "RJ", state: "Rio de Janeiro", lat: -22.79, lon: -43.31 },
  { name: "Belo Horizonte", uf: "MG", state: "Minas Gerais", lat: -19.92, lon: -43.94 },
  { name: "Uberlândia", uf: "MG", state: "Minas Gerais", lat: -18.92, lon: -48.28 },
  { name: "Contagem", uf: "MG", state: "Minas Gerais", lat: -19.93, lon: -44.05 },
  { name: "Juiz de Fora", uf: "MG", state: "Minas Gerais", lat: -21.76, lon: -43.35 },
  { name: "Montes Claros", uf: "MG", state: "Minas Gerais", lat: -16.73, lon: -43.86 },
  { name: "Uberaba", uf: "MG", state: "Minas Gerais", lat: -19.75, lon: -47.93 },
  { name: "Sete Lagoas", uf: "MG", state: "Minas Gerais", lat: -19.47, lon: -44.25 },
  { name: "Vitória", uf: "ES", state: "Espírito Santo", lat: -20.32, lon: -40.34 },
  { name: "Vila Velha", uf: "ES", state: "Espírito Santo", lat: -20.33, lon: -40.29 },
  { name: "Cariacica", uf: "ES", state: "Espírito Santo", lat: -20.26, lon: -40.42 },
  { name: "Curitiba", uf: "PR", state: "Paraná", lat: -25.43, lon: -49.27 },
  { name: "Londrina", uf: "PR", state: "Paraná", lat: -23.31, lon: -51.16 },
  { name: "Maringá", uf: "PR", state: "Paraná", lat: -23.42, lon: -51.94 },
  { name: "Cascavel", uf: "PR", state: "Paraná", lat: -24.96, lon: -53.46 },
  { name: "Ponta Grossa", uf: "PR", state: "Paraná", lat: -25.09, lon: -50.16 },
  { name: "Foz do Iguaçu", uf: "PR", state: "Paraná", lat: -25.55, lon: -54.59 },
  { name: "Florianópolis", uf: "SC", state: "Santa Catarina", lat: -27.59, lon: -48.55 },
  { name: "Joinville", uf: "SC", state: "Santa Catarina", lat: -26.3, lon: -48.85 },
  { name: "Blumenau", uf: "SC", state: "Santa Catarina", lat: -26.92, lon: -49.07 },
  { name: "Chapecó", uf: "SC", state: "Santa Catarina", lat: -27.1, lon: -52.62 },
  { name: "Criciúma", uf: "SC", state: "Santa Catarina", lat: -28.68, lon: -49.37 },
  { name: "Itajaí", uf: "SC", state: "Santa Catarina", lat: -26.91, lon: -48.66 },
  { name: "Porto Alegre", uf: "RS", state: "Rio Grande do Sul", lat: -30.03, lon: -51.23 },
  { name: "Caxias do Sul", uf: "RS", state: "Rio Grande do Sul", lat: -29.17, lon: -51.18 },
  { name: "Pelotas", uf: "RS", state: "Rio Grande do Sul", lat: -31.77, lon: -52.34 },
  { name: "Canoas", uf: "RS", state: "Rio Grande do Sul", lat: -29.92, lon: -51.18 },
  { name: "Santa Maria", uf: "RS", state: "Rio Grande do Sul", lat: -29.69, lon: -53.81 },
  { name: "Passo Fundo", uf: "RS", state: "Rio Grande do Sul", lat: -28.26, lon: -52.41 },
  { name: "Salvador", uf: "BA", state: "Bahia", lat: -12.97, lon: -38.5 },
  { name: "Feira de Santana", uf: "BA", state: "Bahia", lat: -12.27, lon: -38.97 },
  { name: "Vitória da Conquista", uf: "BA", state: "Bahia", lat: -14.86, lon: -40.84 },
  { name: "Camaçari", uf: "BA", state: "Bahia", lat: -12.7, lon: -38.32 },
  { name: "Barreiras", uf: "BA", state: "Bahia", lat: -12.15, lon: -44.99 },
  { name: "Aracaju", uf: "SE", state: "Sergipe", lat: -10.91, lon: -37.07 },
  { name: "Recife", uf: "PE", state: "Pernambuco", lat: -8.05, lon: -34.88 },
  { name: "Jaboatão dos Guararapes", uf: "PE", state: "Pernambuco", lat: -8.11, lon: -35.01 },
  { name: "Caruaru", uf: "PE", state: "Pernambuco", lat: -8.28, lon: -35.97 },
  { name: "Maceió", uf: "AL", state: "Alagoas", lat: -9.67, lon: -35.74 },
  { name: "João Pessoa", uf: "PB", state: "Paraíba", lat: -7.12, lon: -34.86 },
  { name: "Campina Grande", uf: "PB", state: "Paraíba", lat: -7.23, lon: -35.88 },
  { name: "Natal", uf: "RN", state: "Rio Grande do Norte", lat: -5.79, lon: -35.21 },
  { name: "Mossoró", uf: "RN", state: "Rio Grande do Norte", lat: -5.19, lon: -37.34 },
  { name: "Fortaleza", uf: "CE", state: "Ceará", lat: -3.73, lon: -38.53 },
  { name: "Caucaia", uf: "CE", state: "Ceará", lat: -3.73, lon: -38.66 },
  { name: "Sobral", uf: "CE", state: "Ceará", lat: -3.69, lon: -40.35 },
  { name: "Teresina", uf: "PI", state: "Piauí", lat: -5.09, lon: -42.8 },
  { name: "Parnaíba", uf: "PI", state: "Piauí", lat: -2.9, lon: -41.78 },
  { name: "São Luís", uf: "MA", state: "Maranhão", lat: -2.53, lon: -44.3 },
  { name: "Imperatriz", uf: "MA", state: "Maranhão", lat: -5.53, lon: -47.49 },
  { name: "Belém", uf: "PA", state: "Pará", lat: -1.46, lon: -48.5 },
  { name: "Ananindeua", uf: "PA", state: "Pará", lat: -1.37, lon: -48.38 },
  { name: "Santarém", uf: "PA", state: "Pará", lat: -2.44, lon: -54.7 },
  { name: "Marabá", uf: "PA", state: "Pará", lat: -5.37, lon: -49.13 },
  { name: "Macapá", uf: "AP", state: "Amapá", lat: 0.03, lon: -51.07 },
  { name: "Boa Vista", uf: "RR", state: "Roraima", lat: 2.82, lon: -60.67 },
  { name: "Manaus", uf: "AM", state: "Amazonas", lat: -3.1, lon: -60.02 },
  { name: "Rio Branco", uf: "AC", state: "Acre", lat: -9.97, lon: -67.81 },
  { name: "Porto Velho", uf: "RO", state: "Rondônia", lat: -8.76, lon: -63.9 },
  { name: "Palmas", uf: "TO", state: "Tocantins", lat: -10.25, lon: -48.32 },
  { name: "Araguaína", uf: "TO", state: "Tocantins", lat: -7.19, lon: -48.21 },
  { name: "Cuiabá", uf: "MT", state: "Mato Grosso", lat: -15.6, lon: -56.1 },
  { name: "Várzea Grande", uf: "MT", state: "Mato Grosso", lat: -15.65, lon: -56.13 },
  { name: "Rondonópolis", uf: "MT", state: "Mato Grosso", lat: -16.47, lon: -54.64 },
  { name: "Sinop", uf: "MT", state: "Mato Grosso", lat: -11.86, lon: -55.5 },
  { name: "Sorriso", uf: "MT", state: "Mato Grosso", lat: -12.54, lon: -55.71 },
  { name: "Lucas do Rio Verde", uf: "MT", state: "Mato Grosso", lat: -13.06, lon: -55.91 },
  { name: "Campo Grande", uf: "MS", state: "Mato Grosso do Sul", lat: -20.44, lon: -54.65 },
  { name: "Dourados", uf: "MS", state: "Mato Grosso do Sul", lat: -22.22, lon: -54.81 },
  { name: "Três Lagoas", uf: "MS", state: "Mato Grosso do Sul", lat: -20.75, lon: -51.68 },
  { name: "Goiânia", uf: "GO", state: "Goiás", lat: -16.69, lon: -49.26 },
  { name: "Aparecida de Goiânia", uf: "GO", state: "Goiás", lat: -16.82, lon: -49.24 },
  { name: "Anápolis", uf: "GO", state: "Goiás", lat: -16.33, lon: -48.95 },
  { name: "Rio Verde", uf: "GO", state: "Goiás", lat: -17.79, lon: -50.92 },
  { name: "Brasília", uf: "DF", state: "Distrito Federal", lat: -15.79, lon: -47.88 },
  { name: "Taguatinga", uf: "DF", state: "Distrito Federal", lat: -15.83, lon: -48.05 },
];

const normalize = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export const searchLocalCities = (query: string): LocalCity[] => {
  const term = normalize(query);
  if (!term) return [];
  const starts: LocalCity[] = [];
  const contains: LocalCity[] = [];
  for (const city of LOCAL_CITIES) {
    const haystack = normalize(`${city.name} ${city.uf} ${city.state}`);
    const cityName = normalize(city.name);
    if (cityName.startsWith(term)) starts.push(city);
    else if (haystack.includes(term)) contains.push(city);
  }
  return [...starts, ...contains].slice(0, 6);
};
