export type MoodLetter = { title: string; body: string; gesture?: string };
export type Mood = { id: string; icon: string; title: string; letters: MoodLetter[] };

export const moodLetters: Mood[] = [
  {
    id: "despertar", icon: "☀", title: "Cuando despiertes", letters: [
      { title: "Tu primer besito del día", body: "Buenos días, mi mujercita linda. Antes de que empiecen las carreras y las cosas pendientes, quería regalarte este ratito: imagíname acercándome despacito para darte un beso en la frente. Ojalá hoy encuentres algo que te haga reír de verdad. Cuando puedas, cuéntame cómo amaneciste; me encanta saber de ti.", gesture: "Toma agüita y empieza el día con calma, amor." },
      { title: "Me desperté pensando en ti", body: "Mi amor, qué ganas de poder preguntarte cómo dormiste mientras te abrazo un poquito más. Hoy te mando un buenos días lleno de cariño y una petición: no te olvides de ti por estar pendiente de todo lo demás. Mereces desayunar tranquila, respirar y sentirte querida. Yo ya te estoy pensando." },
      { title: "Un rayito de cariño", body: "Si el sol ya entró por tu ventana, imagina que lleva un mensajito mío: te amo y tengo muchas ganas de verte. Si amaneció nublado, te mando el doble de abrazos. Que Dios te acompañe en lo que hagas hoy, mi vida. Aquí hay alguien a quien le alegras los días con solo existir." },
      { title: "Cinco minutitos contigo", body: "Ojalá esta mañana pudiera pedirte cinco minutitos más, acomodarme a tu lado y olvidarme del reloj. Mientras llega ese momento, te dejo estas palabras para acompañarte al despertar. No sé cómo será tu día, pero sí sé que quiero escucharte cuando tengas algo que contar. Un besote, amorcito." },
    ],
  },
  {
    id: "mal-dia", icon: "☁", title: "Cuando tengas un mal día", letters: [
      { title: "Ven, aquí puedes descansar", body: "Mi vida, no hace falta que me digas que todo está bien si hoy no lo está. Puedes contarme que estás cansada, enojada o que simplemente no sabes qué te pasa. No tengo una solución para cada cosa, pero sí tengo ganas de escucharte sin apurarte. Te abrazo mucho, incluso desde aquí.", gesture: "Suelta los hombros y respira despacito un momento." },
      { title: "Hoy no tienes que poder con todo", body: "Amorcito, un día complicado no borra todo lo que eres. Si algo salió mal, no tienes que castigarte repitiéndolo mil veces en tu cabeza. Descansa un poquito y vuelve cuando tengas fuerzas. Me gustaría estar ahí para hacerte compañía en silencio, si eso es lo que necesitas. Te quiero también en los días desordenados." },
      { title: "Un lugarcito para ti", body: "Quisiera hacerte un espacio a mi lado, taparte con una cobijita y preguntarte si quieres hablar o solo un abrazo. Aunque hoy nos toque por mensaje, esa pregunta sigue siendo tuya. No hace falta que te animes de inmediato para merecer cariño. Me importas así, con todo lo que hoy estés sintiendo." },
      { title: "De a poquito, mi amor", body: "No resolvamos la semana entera esta noche. Vamos de a poquito: algo de comer, un vaso de agua, un descanso y después vemos. Sé que a veces pesa mucho lo que no se ve. Si te sirve, escríbeme lo que traigas atravesado; quiero conocerte también en esos momentos. Te mando un abrazo larguísimo." },
    ],
  },
  {
    id: "dormir", icon: "☾", title: "Cuando no puedas dormir", letters: [
      { title: "Te guardo el lado de mi abrazo", body: "Si pudiera estar ahí, te abrazaría suavecito para que te acomodes y encuentres una posición cómoda. No tendríamos que conversar de nada importante. Tal vez solo contarnos una tontería bajito y dejarnos ganar por el sueño. Por esta noche, imagina mi mano en la tuya. Descansa, mi mujercita linda." },
      { title: "Mañana seguimos", body: "Mi amor, sé que a estas horas los pensamientos a veces hacen mucho ruido. Lo que quedó pendiente puede esperar un ratito. Deja esta cartita como si fuera un beso de buenas noches y ponte cómoda. Deseo que tu cuerpo encuentre descanso y que mañana amanezcas un poco más tranquila. Te amo mucho." },
      { title: "Un besito de buenas noches", body: "Te mando un beso en la frente, otro en la mejilla y uno de esos abrazos que parecen decir: ya puedes soltar el día. Gracias por haber llegado hasta aquí, incluso si fue una jornada larga. No te exijas dormir de inmediato. Solo descansa a tu ritmo, amorcito; esta cartita se queda acompañándote." },
      { title: "Debajo del mismo cielo", body: "Me gusta pensar que, aunque hoy durmamos lejos, compartimos el mismo cielo. Si miras un ratito por la ventana, acuérdate de que tengo ganas de volver a darte las buenas noches en persona. Hasta entonces, aquí va mi abrazo de hoy. Que Dios te cuide y te regale un descanso bonito, mi vida." },
    ],
  },
  {
    id: "extranar", icon: "♡", title: "Cuando me extrañes", letters: [
      { title: "Yo también tengo ganas de verte", body: "Mi vida, a mí también me hace falta tenerte cerca. Me hacen falta las conversaciones sin mirar el teléfono, tus gestos y ese ratito en el que por fin nos abrazamos. No voy a fingir que la distancia siempre es fácil. Por eso quise dejarte este pedacito de cariño: para acompañarte un poquito hasta que podamos vernos." },
      { title: "Guárdame este abrazo", body: "Imagina que toco tu puerta, me miras y ya sabes que vengo por un abrazo largo. Ese que empieza con una sonrisa y termina con un «te extrañé muchísimo». Tengo muchas ganas de ese momento. Mientras llega, guarda esta cartita como uno de los besitos que te debo, amorcito." },
      { title: "Un ratito cerquita", body: "Ojalá hubiera un botón para aparecer a tu lado cinco minutos. Lo usaría para abrazarte, preguntarte cómo vas y mirarte mientras me cuentas cualquier cosa. Esta página es mi intento de hacerte compañía desde donde estoy. Si te dan ganas, mándame un mensajito; me encantará leerte." },
      { title: "La próxima vez que te vea", body: "Ya estoy imaginando la próxima vez que podamos estar juntitos. No tiene que ser un plan enorme: me basta con caminar contigo o sentarnos a conversar. Te extraño por esas cosas pequeñas, por cómo se siente compartir el día a tu lado. Te mando un beso enorme hasta que llegue el de verdad." },
    ],
  },
  {
    id: "sonreir", icon: "✧", title: "Cuando necesites sonreír", letters: [
      { title: "Un abrazo de oso perezoso", body: "Aviso importante, mi amor: te ha llegado un abrazo de oso perezoso. Es grandote, un poquito torpe y tarda muchísimo en soltarte. Incluye un beso en la nariz y una sonrisa boba de mi parte. Si te sacó aunque sea una sonrisita, ya hizo su trabajo. Te quiero, preciosa." },
      { title: "Se busca una sonrisa tuya", body: "Hoy tengo una misión muy seria: imaginarte sonriendo frente al teléfono. Para intentarlo, te mando un beso exageradamente ruidoso y un abrazo que seguramente te despeinaría. No prometo que este mensajito sea muy elegante, pero viene con todo mi cariño y con muchas ganas de verte contentita." },
      { title: "Mi parte favorita", body: "Hay un momento que me encanta: cuando algo te da risa y ya no puedes disimularlo. Ojalá pudiera guardarlo en un frasquito para los días grises. Como todavía no sé hacer eso, te dejo esta confesión: me gusta muchísimo verte feliz. Y sí, seguramente estoy sonriendo mientras escribo esto." },
    ],
  },
  {
    id: "dudar", icon: "❋", title: "Cuando dudes de ti", letters: [
      { title: "No te hables tan duro", body: "Mi amor, si hoy te estás comparando con todo el mundo, ven un ratito aquí. No tienes que llevar el ritmo de nadie más. Estás aprendiendo, cambiando y haciendo lo que puedes con lo que tienes. Me gustaría que te miraras con la paciencia con la que mirarías a alguien que quieres. Mereces ese mismo cariño." },
      { title: "Quiero recordarte algo", body: "Que algo te cueste no significa que no puedas aprenderlo. Y si hoy necesitas ayuda, tampoco tienes que avergonzarte. No quiero que sientas que debes ser perfecta para que yo te quiera. Me gusta conocerte de verdad, con tus dudas y tus intentos. Vamos paso a paso, mi vida." },
      { title: "A tu propio ritmo", body: "Hay días en los que los avances parecen chiquititos. Aun así cuentan, amorcito. Descansar, volver a intentarlo o pedir que te expliquen algo también son formas de seguir. No conozco todas las respuestas, pero sí quiero acompañarte mientras encuentras las tuyas. Te mando un beso y un poquito de ánimo." },
    ],
  },
  {
    id: "alegria", icon: "✦", title: "Cuando te pase algo bonito", letters: [
      { title: "¡Cuéntamelo todo!", body: "Mi vida, si abriste esta carta porque te pasó algo bonito, ya me dieron ganas de saber qué fue. Cuéntamelo con todos los detalles, incluso los que parezcan pequeños. Quiero celebrar contigo, decirte que me alegra y hacerte mil preguntas. Qué lindo que hoy tengas algo que te saque una sonrisa." },
      { title: "Un besito para celebrar", body: "Si estuviera ahí, te daría uno de esos abrazos en los que casi te levanto del piso. Me encanta poder alegrarme contigo. Guarda este momento, amorcito; tal vez después nos guste recordarlo juntos. Hoy brindo por esa buena noticia con un beso enorme desde aquí." },
      { title: "Las alegrías también se comparten", body: "No tienes que esperar a que sea un logro gigante para contármelo. Si algo te hizo feliz, a mí me interesa. Una conversación bonita, una tarea que terminaste o algo rico que comiste: quiero conocer esas partes de tus días. Me hace ilusión que podamos celebrar lo cotidiano, mi amor." },
    ],
  },
  {
    id: "carino", icon: "❣", title: "Cuando quieras un poquito de amor", letters: [
      { title: "Porque sí, porque te quiero", body: "Esta cartita no tiene una fecha especial ni una razón enorme. Solo me dieron ganas de decirte que te amo. Que me gusta compartir contigo y que quiero seguir descubriendo cosas de ti. Ojalá al leer esto sientas un poquito del cariño con el que lo dejé aquí, mi mujercita linda." },
      { title: "Un sitio en mis días", body: "Me gusta cuando apareces en medio de un día normal con un mensaje, una foto o algo que quieres contarme. Esas cosas hacen que la distancia se sienta un poquito más pequeña. Gracias por darme espacio en tus días, amorcito. Te mando un abrazo para que lo uses cuando te haga falta." },
      { title: "Aquí va otro te amo", body: "Tal vez ya te lo dije hoy, pero quiero decírtelo otra vez: te amo, mi vida. Me hace ilusión seguir construyendo algo bonito contigo, con paciencia y con conversaciones sinceras. Por ahora te regalo este ratito de ternura y un beso de esos que quisiera darte en persona." },
    ],
  },
];

export function pickDifferent<T>(items: readonly T[], previous?: T): T {
  const choices = items.filter(item => item !== previous);
  const pool = choices.length ? choices : items;
  if (!pool.length) throw new Error("No hay cartitas para elegir.");
  return pool[Math.floor(Math.random() * pool.length)];
}

export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
