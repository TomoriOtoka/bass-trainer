// Everything you are likely to change lives here.
window.CONFIG = {
  studentName: "Rechele",

  // Sync (optional, see README). Leave empty to keep data on this device only.
  syncUrl: "https://script.google.com/macros/s/AKfycbxS7LN_Wq1nrNiTNdv92_aHO2ZQ5odjyWb730n7x78wGhUTjPwD3-nNmTF20KJjTFTexw/exec",
  writeKey: "envio-12345",

  weeklyMinutesTarget: 45,   // used by the teacher view
  restDaysPerWeek: 1,        // missed days forgiven without breaking the streak

  rhythm: {
    startBpm: 65, minBpm: 45, maxBpm: 120,
    step: 4,          // BPM change applied the NEXT day
    levelUpAt: 90,    // best score of the day >= this (A+) -> faster
    easeOffAt: 50,    // best score of the day below this -> slower
    exercises: [
      { id: "whole",   name: "Redondas",   beats: 4, bars: 40 },
      { id: "half",    name: "Blancas",    beats: 2, bars: 40 },
      { id: "quarter", name: "Negras", beats: 1, bars: 40 }
    ]
  },

  // Draft routine: edit freely. Keep the id stable so history stays linked.
  bass: [
    { id: "thumb", name: "Posición del pulgar", minutes: 3, bpm: 0,
      video: "https://www.youtube.com/watch?v=YvBCTH3-z8g",   // enlace de YouTube de tu tutorial
      how: "Sin pulsar cuerdas. Apoya el pulgar plano detrás del mástil, a la altura del dedo medio. Pisa una nota, relaja y levanta. Revisa el pulgar cada vez." },
    { id: "pluck", name: "Pulsación al aire", minutes: 3, bpm: 60,
      video: "https://www.youtube.com/watch?v=FNM-lNO1G4I",   // enlace de YouTube de tu tutorial
      how: "Cuerda Mi (primera) al aire, una pulsación por clic. Alterna índice y medio. Apoya el pulgar de la mano que pulsa en la pastilla." },
    { id: "steps", name: "Pasos con dos dedos", minutes: 3, bpm: 50,
      video: "https://www.youtube.com/watch?v=B5_K4EZ9eFc",   // enlace de YouTube de tu tutorial
      how: "Cuerda La (segunda), trastes 5 y 6. Toca con el indice el 5 y luego medio el 6, una nota cada cuatro clics (en el 1). Deja el índice apoyado mientras pisa el medio." },
    { id: "moves", name: "Cambios de nota fundamental", minutes: 3, bpm: 50,
      video: "https://www.youtube.com/watch?v=cJ1Ka1HdaqQ",   // enlace de YouTube de tu tutorial
      how: "Toma los dos primeros acordes de tu canción. Toca cada fundamental durante cuatro clics y cambia. Muévete con anticipación y llega en el tiempo 1." }
  ],

  song: {
    title: "High and Dry - Radiohead",
    youtube: "https://www.youtube.com/watch?v=7fv84nPfTH0",                  // paste the YouTube link here
    bpm: 88,                      // set to the song's real tempo
    beatsPerBar: 4,
    chords: ["Fa# (segundo traste, primera cuerda)", "La (quinto traste, primera cuerda)", "Mi (primera cuerda al aire)", "Mi (primera cuerda al aire)"]  // one entry per bar, in order
  },

  // Checked automatically in the teacher view.
  goals: [
    { name: "Redondas: A o más a 70 BPM",   type: "rhythm", exercise: "whole",   bpm: 70, score: 85 },
    { name: "Negras: A o más a 70 BPM", type: "rhythm", exercise: "quarter", bpm: 70, score: 85 },
    { name: "Canción completa sin perder el pulso",   type: "song" }
  ]
};
