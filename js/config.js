/* =========================================================
   CONFIG — tudo que você vai querer trocar fica aqui
   ========================================================= */
window.SITE = {
  // Contagem regressiva (horário de Brasília)
  estreia: '2026-12-17T00:00:00-03:00',

  // Rodapé / CTA
  autor: 'Nathan Almeida',
  whatsapp: '5586999999999', // só números, com DDI 55 + DDD
  whatsappMsg: 'Oi Nathan! Vi o site do Doutor Destino e quero um site assim pro meu negócio.',

  // Hero: as DUAS imagens precisam ter o MESMO tamanho e o MESMO enquadramento
  hero: {
    mascara: 'assets/hero/destino-mascara.webp', // camada A (padrão)
    rosto:   'assets/hero/destino-rosto.webp',   // camada B (revelada pelo mouse)
    corBorda: [0.35, 1.0, 0.62]                  // brilho da borda da revelação (RGB 0–1)
  },

  // Sequência de frames no scroll
  // ex.: assets/sequencia/frame_0001.webp ... frame_0120.webp
  sequencia: {
    pasta: 'assets/sequencia/',
    prefixo: 'frame_',
    digitos: 4,
    ext: 'webp',
    total: 0
  },

  // Times — img: true quando existir assets/times/<slug>.webp
  times: [
    { slug: 'vingadores', nome: 'Vingadores', membros: [
      'Thor — Chris Hemsworth', 'Sam Wilson / Capitão América — Anthony Mackie', 'Homem-Formiga — Paul Rudd',
      'Loki — Tom Hiddleston', 'Shang-Chi — Simu Liu', 'Joaquín Torres / Falcão — Danny Ramirez' ] },
    { slug: 'novos-vingadores', nome: 'Novos Vingadores', membros: [
      'Yelena Belova — Florence Pugh', 'Bucky Barnes — Sebastian Stan', 'Sentry — Lewis Pullman',
      'Guardião Vermelho — David Harbour', 'Agente Americano — Wyatt Russell', 'Fantasma — Hannah John-Kamen' ] },
    { slug: 'x-men', nome: 'X-Men', membros: [
      'Professor Xavier — Patrick Stewart', 'Magneto — Ian McKellen', 'Ciclope — James Marsden',
      'Mística — Rebecca Romijn', 'Noturno — Alan Cumming', 'Gambit — Channing Tatum', 'Fera — Kelsey Grammer' ] },
    { slug: 'wakandanos', nome: 'Wakandanos', membros: [
      'Shuri / Pantera Negra — Letitia Wright', "M'Baku — Winston Duke", 'Namor — Tenoch Huerta' ] },
    { slug: 'quarteto', nome: 'Quarteto Fantástico', membros: [
      'Sr. Fantástico — Pedro Pascal', 'Mulher Invisível — Vanessa Kirby',
      'Tocha Humana — Joseph Quinn', 'O Coisa — Ebon Moss-Bachrach' ] },
    { slug: 'retornos', nome: 'Os que voltam', membros: [
      'Steve Rogers — Chris Evans', 'Peggy Carter — Hayley Atwell' ] }
  ],

  // Maratona oficial (lista do Disney+)
  maratona: [
    ['2000', 'X-Men: O Filme', 'Fox'],
    ['2003', 'X-Men 2', 'Fox'],
    ['2011', 'Capitão América: O Primeiro Vingador', 'Saga do Infinito'],
    ['2012', 'Os Vingadores', 'Saga do Infinito'],
    ['2018', 'Vingadores: Guerra Infinita', 'Saga do Infinito'],
    ['2019', 'Vingadores: Ultimato', 'Saga do Infinito'],
    ['2021', 'Loki (série)', 'Multiverso'],
    ['2021', 'Shang-Chi e a Lenda dos Dez Anéis', 'Multiverso'],
    ['2021', 'Homem-Aranha: Sem Volta para Casa', 'Multiverso'],
    ['2022', 'Doutor Estranho no Multiverso da Loucura', 'Multiverso'],
    ['2022', 'Pantera Negra: Wakanda para Sempre', 'Multiverso'],
    ['2024', 'Deadpool & Wolverine', 'Multiverso'],
    ['2025', 'Capitão América: Admirável Mundo Novo', 'Multiverso'],
    ['2025', 'Thunderbolts*', 'Multiverso'],
    ['2025', 'Quarteto Fantástico: Primeiros Passos', 'Multiverso']
  ]
};
