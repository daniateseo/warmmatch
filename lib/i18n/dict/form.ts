/* i18n namespace "form". Keys are identical in en and es; {name} placeholders are filled by t(key, vars). */
const form = {
  en: {
    // intro
    "intro.eyebrow": "Your profile",
    "intro.eyebrowEvent": "Your profile · {event}",
    "intro.titleA": "7 questions.",
    "intro.titleB": "Under a minute.",
    "intro.sub": "We use this to take your temperature with everyone in the room. Tap whatever applies.",
    "intro.editTitle": "Edit your profile",
    "intro.editSub": "Change whatever you need. Your card in the room updates the moment you save.",
    "intro.editOtherEvent": "Check your details and join the room at {event}.",
    "intro.thisEvent": "this event",
    "have.title": "You already have a profile",
    "have.go": "Go to the room",

    // mode step
    "mode.question": "What brings you here tonight?",
    "mode.hint": "You can switch anytime from the top bar.",
    "mode.business": "Business",
    "mode.businessDesc": "Deals, partners, clients.",
    "mode.spark": "Spark",
    "mode.sparkDesc": "Chemistry. Anonymous until mutual.",
    "mode.warm": "Warm",
    "mode.warmDesc": "Both. Why choose?",
    "mode.loading": "Checking the room…",
    "mode.picked": "You're here for {mode}.",
    "mode.change": "Change",

    // sample profile
    "sample.ask": "Just looking around?",
    "sample.button": "Try with a sample profile",
    "sample.guest": "Guest {n}",
    "sample.roles": "Sales director|Founder|Operations manager|Head of Growth|CTO|Partner",

    // progress
    "progress.step": "Step {n} of {total}",
    "progress.aria": "Form progress",
    "progress.steps": "Form steps",
    "progress.stepLabel": "Step {n}: {title}",

    // steps
    "step1.title": "About you",
    "step1.desc": "This is how people in the room will see you.",
    "step2.title": "Your business",
    "step2.desc": "Questions 1 and 6.",
    "step3.title": "What you offer",
    "step3.desc": "Question 2.",
    "step4.title": "What you need",
    "step4.desc": "Question 3.",
    "step5.title": "Your buying moment",
    "step5.desc": "Questions 4 and 5.",
    "step6.title": "Your network",
    "step6.desc": "Question 7 and interests (optional).",

    // fields
    "field.name": "Name",
    "field.namePh": "e.g. Ana López",
    "field.company": "Company",
    "field.companyPh": "e.g. Datalab MX",
    "field.role": "Role",
    "field.rolePh": "e.g. Head of Sales",
    "field.optional": "(optional)",

    // questions
    "q.tag": "Q{n}",
    "q1": "What industry are you in?",
    "q6": "Where do you operate?",
    "q2": "What do you sell or do?",
    "q2.help": "Pick everything you sell. It's half of your match.",
    "q3": "What do you need to buy or solve?",
    "q3.help": "What you need to buy, hire or fix this year.",
    "q4": "What's your project budget? (MXN)",
    "q5": "When do you plan to buy or hire?",
    "q7": "Which associations are you part of?",
    "q7.help": "Not part of any? Leave it empty.",
    "interests": "What are you into?",
    "interests.help": "Easy topics to break the ice.",
    "chips.countOne": "1 selected",
    "chips.countMany": "{n} selected",

    // validation
    "err.name": "Tell us your name so people can find you.",
    "err.company": "Add your company — it's half of your match.",
    "err.industry": "Pick your industry.",
    "err.city": "Pick where you operate.",
    "err.offer": "Pick at least one thing you offer.",
    "err.need": "Pick at least one thing you need.",
    "err.budget": "Pick a budget range.",
    "err.cycle": "Pick when you plan to buy.",
    "err.save": "We couldn't save your profile. Check your connection and try again.",
    "err.config": "The app isn't connected to its database yet. Let the organizers know.",
    "err.title": "Something went cold.",

    // actions
    "btn.back": "Back",
    "btn.next": "Next",
    "btn.submit": "Read the room",
    "btn.save": "Save and go to the room",
    "btn.sending": "Reading the room…",
    "btn.saving": "Saving…",

    // shortcut (hero)
    "shortcut.title": "You already have a profile, {name}.",
    "shortcut.sub": "Your room is waiting.",
    "shortcut.go": "Go to the room",
    "shortcut.edit": "Edit profile",
  },
  es: {
    // intro
    "intro.eyebrow": "Tu perfil",
    "intro.eyebrowEvent": "Tu perfil · {event}",
    "intro.titleA": "7 preguntas.",
    "intro.titleB": "Menos de un minuto.",
    "intro.sub": "Con esto medimos tu temperatura con cada persona en la sala. Toca lo que aplique.",
    "intro.editTitle": "Edita tu perfil",
    "intro.editSub": "Cambia lo que necesites. Tu tarjeta en la sala se actualiza en cuanto guardes.",
    "intro.editOtherEvent": "Revisa tus datos y entra a la sala de {event}.",
    "intro.thisEvent": "este evento",
    "have.title": "Ya tienes perfil",
    "have.go": "Ir a la sala",

    // mode step
    "mode.question": "¿A qué vienes hoy?",
    "mode.hint": "Puedes cambiarlo cuando quieras desde la barra de arriba.",
    "mode.business": "Business",
    "mode.businessDesc": "Negocios, socios, clientes.",
    "mode.spark": "Spark",
    "mode.sparkDesc": "Química. Anónimo hasta que sea mutuo.",
    "mode.warm": "Warm",
    "mode.warmDesc": "Las dos. ¿Para qué elegir?",
    "mode.loading": "Revisando la sala…",
    "mode.picked": "Vienes por {mode}.",
    "mode.change": "Cambiar",

    // sample profile
    "sample.ask": "¿Solo quieres echar un vistazo?",
    "sample.button": "Probar con un perfil de ejemplo",
    "sample.guest": "Invitado {n}",
    "sample.roles": "Directora comercial|Fundador|Gerente de operaciones|Head of Growth|Director de TI|Socia",

    // progress
    "progress.step": "Paso {n} de {total}",
    "progress.aria": "Avance del formulario",
    "progress.steps": "Pasos del formulario",
    "progress.stepLabel": "Paso {n}: {title}",

    // steps
    "step1.title": "Sobre ti",
    "step1.desc": "Así te verán en la sala.",
    "step2.title": "Tu negocio",
    "step2.desc": "Preguntas 1 y 6.",
    "step3.title": "Qué ofreces",
    "step3.desc": "Pregunta 2.",
    "step4.title": "Qué necesitas",
    "step4.desc": "Pregunta 3.",
    "step5.title": "Tu momento de compra",
    "step5.desc": "Preguntas 4 y 5.",
    "step6.title": "Tu red",
    "step6.desc": "Pregunta 7 e intereses (opcional).",

    // fields
    "field.name": "Nombre",
    "field.namePh": "Ej. Ana López",
    "field.company": "Empresa",
    "field.companyPh": "Ej. Datalab MX",
    "field.role": "Cargo",
    "field.rolePh": "Ej. Directora comercial",
    "field.optional": "(opcional)",

    // questions
    "q.tag": "P{n}",
    "q1": "¿En qué industria estás?",
    "q6": "¿Dónde operas?",
    "q2": "¿Qué vendes o a qué te dedicas?",
    "q2.help": "Elige todo lo que vendes. Es la mitad de tu match.",
    "q3": "¿Qué necesitas comprar o resolver?",
    "q3.help": "Lo que necesitas comprar, contratar o resolver este año.",
    "q4": "¿Cuál es tu presupuesto por proyecto? (MXN)",
    "q5": "¿Cuándo planeas comprar o contratar?",
    "q7": "¿De qué cámaras o asociaciones eres parte?",
    "q7.help": "¿No estás en ninguna? Déjalo vacío.",
    "interests": "¿Qué te late?",
    "interests.help": "Temas fáciles para romper el hielo.",
    "chips.countOne": "1 elegido",
    "chips.countMany": "{n} elegidos",

    // validation
    "err.name": "Dinos tu nombre para que te encuentren.",
    "err.company": "Agrega tu empresa: es la mitad de tu match.",
    "err.industry": "Elige tu industria.",
    "err.city": "Elige dónde operas.",
    "err.offer": "Elige al menos una cosa que ofreces.",
    "err.need": "Elige al menos una cosa que necesitas.",
    "err.budget": "Elige un rango de presupuesto.",
    "err.cycle": "Elige cuándo planeas comprar.",
    "err.save": "No pudimos guardar tu perfil. Revisa tu conexión e intenta de nuevo.",
    "err.config": "La app todavía no está conectada a su base de datos. Avísale al equipo organizador.",
    "err.title": "Algo se enfrió.",

    // actions
    "btn.back": "Atrás",
    "btn.next": "Siguiente",
    "btn.submit": "Leer la sala",
    "btn.save": "Guardar e ir a la sala",
    "btn.sending": "Leyendo la sala…",
    "btn.saving": "Guardando…",

    // shortcut (hero)
    "shortcut.title": "Ya tienes perfil, {name}.",
    "shortcut.sub": "Tu sala te está esperando.",
    "shortcut.go": "Ir a la sala",
    "shortcut.edit": "Editar perfil",
  },
} satisfies { en: Record<string, string>; es: Record<string, string> };

export default form;
