import { privateMedia } from "./private-media.ts";
import type { Letter } from "./calendar-types.ts";
// Contenido privado del calendario. Las cartas salen del servidor solo cuando llega su fecha.
import { firstDate, start, dayMs } from "./calendar-schedule.ts";
export { firstDate, start, dayMs };
export const anniversary = "2026-11-13";
// Horas sorteadas una sola vez: no se mueven al recargar o reiniciar el servidor.
// Minutos desde medianoche, siempre entre las 08:00 y las 22:00 de Ecuador.
export const releaseMinutes = [540, 637, 1103, 1251, 884, 1018, 572, 1176, 943, 1297, 799, 1085, 663, 1238, 966];
export const letters: Letter[] = [
  { title:"Aunque hoy me vaya", symbol:"♡", body:"Amorcito de mi vida, si estás leyendo esto, seguramente ya estoy de viaje. Me cuesta pensar en los días en los que no podré abrazarte como quisiera, pero no quiero que esta distancia te haga sentir solita. Desde hoy, cada día tendrás aquí un pedacito de mí. Guárdame un abracito para cuando regrese. Te amo muchísimo.", gesture:"Hoy quiero que te regales una sonrisa por los dos." },
  { title:"Un beso de buenos días", symbol:"☀", body:"Buenos días, mi mujercita linda. Ojalá pudiera despertarte con un besito y preguntarte cómo amaneciste. Espero que hoy te vaya bonito, que nadie te haga dar rabia y que tengas un ratito para descansar. Aunque no esté ahí, estoy pensando en ti.", gesture:"Cuando despiertes, imagina que te doy un beso en la frente." },
  { title:"Lo bonito de coincidir", symbol:"✧", body:"Desde que llegaste a mi vida, tengo otra razón para sonreír. Me encanta ir descubriendo tus ocurrencias, tus gestos y esas cositas que te hacen ser tú. Gracias por permitirme conocerte y compartir contigo tantos ratitos. Quiero seguir construyendo recuerdos a tu lado.", gesture:"Recuerda una de esas risas nuestras que no puedes olvidar." },
  { title:"Nochebuena contigo", symbol:"✦", body:"Mi amor, esta Nochebuena quisiera tenerte cerquita y darte un abrazo enorme. Le pido a Dios que te cuide, que te regale una noche bonita y que te acompañe siempre. Aun desde lejos, mi corazón tiene un lugar guardadito para ti.", gesture:"Cuando veas las luces de Navidad, piensa que te mando un beso." },
  { title:"Mi regalo favorito", symbol:"✺", body:"Feliz Navidad, amor de mi vida. No necesito encontrar un regalo perfecto para sentirme afortunado; me hace feliz tenerte en mi vida. Te deseo mucha paz, alegría y cariño. Ojalá pudiera abrazarte esta mañana. Te mando todo mi amor, hasta donde estés.", gesture:"Haz algo que te haga feliz hoy; me encantará que me lo cuentes." },
  { title:"Para tus días difíciles", symbol:"♡", body:"Cariñito mío, si hoy las cosas no salen como esperabas, recuerda que no tienes que poder con todo. Respira, descansa cuando lo necesites y sé cariñosa contigo. Me encantaría estar a tu lado para escucharte sin prisas. Aquí tienes un abrazo de oso perezoso, solo para ti.", gesture:"Date un descanso de cinco minutos, sin culparte por nada." },
  { title:"Un domingo de mimos", symbol:"☁", body:"Mi amor, hoy me dieron ganas de esos abrazos largos en los que no hace falta decir nada. De estar cerquita de ti, conversar de cualquier cosa y reírnos hasta que se nos olvide la hora. Ya tendremos más momentos así. Por ahora te mando muchos besotes.", gesture:"Ponte cómoda y escucha esa canción que te hace pensar en nosotros." },
  { title:"Ya ha pasado una semana", symbol:"✧", body:"Una semanita desde que me fui, mi vida. No sabes las ganas que tengo de verte. Gracias por estar presente incluso cuando estamos lejos. Cada día que pasa es uno menos para volver a encontrarnos. Sigue cuidándote mucho, que yo quiero verte contentita.", gesture:"Cuéntame una cosita bonita que te haya pasado esta semana." },
  { title:"Las pequeñas cosas", symbol:"❋", body:"Me gusta pensar en lo sencillo: un mensaje tuyo, una conversación, una sonrisa inesperada. No todo tiene que ser perfecto o enorme para ser especial. A veces lo más bonito de mis días es saber que estás en ellos. Gracias por ser tú, mujercita linda.", gesture:"Hoy guarda una pequeña alegría para contarme después." },
  { title:"Antes de cerrar el año", symbol:"✦", body:"Mi amor, ya casi termina este año y me alegra haberte encontrado en él. Quiero agradecerte por los momentos, por las conversaciones y por darme la oportunidad de crecer a tu lado. Espero que lo que viene nos encuentre queriéndonos con paciencia, sinceridad y mucho cariño.", gesture:"Piensa en algo que quisieras que hagamos juntitos el próximo año." },
  { title:"Mi último abrazo del año", symbol:"✴", body:"Amorcito, si pudiera elegir cómo recibir el año, me encantaría hacerlo con un abrazo tuyo. Que este 2027 te traiga cosas lindas, tranquilidad y sueños cumplidos. Gracias por ser parte de mi 2026. Te mando un beso enorme, de esos que duran un ratito más.", gesture:"A medianoche acuérdate de que te estoy deseando lo mejor." },
  { title:"Un año nuevo para nosotros", symbol:"☀", body:"¡Feliz año, mi vida! Que Dios te bendiga y te cuide muchísimo. Deseo que este nuevo año esté lleno de oportunidades, aprendizajes, risas y momentos juntitos. No te prometo que todos los días sean perfectos, pero sí quiero poner de mi parte para que nuestro cariño siga creciendo.", gesture:"Elige un deseo bonito para ti en este nuevo año." },
  { title:"Cada vez falta menos", symbol:"♡", body:"Me emociona pensar que pronto podré volver a verte, mi amor. Imagino ese momento de encontrarnos y darte un abrazo de los que he estado guardando. Espero que estos mensajitos te hayan hecho sentirme un poquito más cerca.", gesture:"Reserva un abrazo extra largo para cuando nos veamos." },
  { title:"Te guardo un abrazo", symbol:"❣", body:"Mañana termina nuestro pequeño calendario, pero no mis ganas de mandarte mensajes bonitos. Quiero seguir diciéndote cuánto te amo de mil maneras diferentes, incluso en los días normales. Te extraño muchísimo, mi amor. Ya casi podemos convertir todos estos besitos de lejos en besitos de verdad.", gesture:"Cuando me extrañes, vuelve a abrir cualquiera de estas cartas." },
  { title:"Hasta volver a abrazarte", symbol:"♥", body:"Mi vida, llegamos al 4 de enero. Gracias por abrir cada pedacito de mí que te dejé aquí. Quería que, mientras estuviéramos lejos, tuvieras algo para recordarte lo especial que eres para mí. La distancia no cambia mis ganas de verte, cuidarte y seguir compartiendo la vida contigo. Te amo mucho, muchísimo. Este calendario termina, pero nuestro cariño continúa.", gesture:"El siguiente abrazo ya no necesita una pantalla." }
].map((letter, i) => ({ ...letter, id: i+1, release: firstDate+i*dayMs+releaseMinutes[i]*60_000, photo: privateMedia[i+1]?.photo ? "/api/media/"+(i+1)+"/photo" : null, audio: privateMedia[i+1]?.audio ? "/api/media/"+(i+1)+"/audio" : null, song: null }));

export function calendarAt(now: number, entries: Letter[] = letters) {
  return {
    now,
    start: entries[0]?.release ?? start,
    anniversary,
    days: entries.map(({id,release,title,symbol,body,gesture,photo,audio,song}) => now >= release
      ? {id,release,unlocked:true,title,symbol,body,gesture,photo,audio,song}
      : {id,release,unlocked:false}),
  };
}
