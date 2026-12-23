const TRANSLATIONS = {
  "es": {
    "home_welcome": "BIENVENIDOS AL ANOTADOR DE GENERALA",
    "home_title": "COMENZAR",
    "home_lang": "SELECCIONAR IDIOMA",
    "rules_button": "CÓMO JUGAR",
    "rules_title": "Cómo jugar a la Generala",
    "rules_lead": "El objetivo es sumar más puntos que los demás completando las categorías de la planilla.",
    "rules_turn_title": "En tu turno",
    "rules_turn_text": "Tirá cinco dados hasta tres veces. Después de cada tiro podés guardar los dados que te sirven y volver a tirar los otros.",
    "rules_categories_title": "Qué anotar",
    "rules_numbers": "Del 1 al 6: sumá el valor de los dados que muestran ese número.",
    "rules_figures": "Escalera: 20 armada o 25 servida. Full: 30 armada o 35 servida. Póker: 40 armado o 45 servido. Servida significa lograrlo en el primer tiro.",
    "rules_generala": "Generala vale 50 puntos y Doble Generala vale 100.",
    "rules_mark_title": "Usá cada categoría una vez",
    "rules_mark_text": "Al terminar tu turno elegí una categoría libre. Si no querés o no podés anotar puntos, tachala: queda ocupada y vale cero.",
    "rules_end_title": "Final de partida",
    "rules_end_text": "Gana quien tenga más puntos cuando todos los jugadores activos completen la planilla, o cuando quede una sola persona con chances de alcanzar el liderazgo. Si hay empate, comparten la victoria.",
    "rules_dice_note": "Este anotador lleva los puntajes; los dados se tiran por separado.",
    "welcome": "Bienvenidos al Anotador de Generala",
    "player_name_hint": "Nombre del jugador",
    "player_default": "Jugador {n}",
    "new_game": "Nueva Partida",
    "load_game": "Cargar Partida",
    "back_to_menu": "Volver al Menú",
    "turn_of": "Turno de:",
    "select_color": "Seleccionar Color",
    "select_score": "Seleccionar Puntaje",
    "error": "Error",
    "choose_language": "Elegir Idioma",
    "confirm": "Confirmar",
    "confirm_turn": "¿Seguro que querés anotar en {target} siendo turno de {current}?",
    "confirm_new_game": "Esto borra todos los puntajes de la partida actual. ¿Seguro?",
    "yes": "Sí",
    "no": "No",
    "cancel": "Cancelar",
    "clear_cell": "Borrar",
    "max_players": "Máximo 10 jugadores.",
    "min_players": "Mínimo 2 jugadores.",
    "no_saved_game": "No hay partida guardada.",
    "category_header": "Categoría",
    "total": "Total",
    "confirm_eliminated_score": "¿Seguro que vas a anotar en {name} estando eliminado?",
    "eliminated_badge": "ELIMINADO",
    "elimination_notice": "¡{name} quedó eliminado! Ya no puede alcanzar al líder.",
    "scratch": "Tachar",
    "end_game": "Fin del Juego",
    "winner_msg": "¡{name} ganó con {score} puntos!",
    "tie_msg": "¡Empate entre {names} con {score} puntos!",
    "made": "Armada",
    "served": "Servida",
    "congrats": "¡Felicitaciones al campeón!",
    "congrats_tie": "¡Felicitaciones a los campeones!",
    "eliminated": "Ya no puede alcanzar al líder",
    "close": "Cerrar"
  },
  "en": {
    "home_welcome": "WELCOME TO THE GENERALA SCOREKEEPER",
    "home_title": "START",
    "home_lang": "SELECT LANGUAGE",
    "rules_button": "HOW TO PLAY",
    "rules_title": "How to play Generala",
    "rules_lead": "Score more points than the other players by filling the score sheet categories.",
    "rules_turn_title": "Your turn",
    "rules_turn_text": "Roll five dice up to three times. After each roll, keep the dice you want and reroll the rest.",
    "rules_categories_title": "What to score",
    "rules_numbers": "1 to 6: add the dice showing that number.",
    "rules_figures": "Straight: 20 made or 25 served. Full: 30 made or 35 served. Poker: 40 made or 45 served. Served means made on the first roll.",
    "rules_generala": "Generala is worth 50 points; Double Generala is worth 100.",
    "rules_mark_title": "Use each category once",
    "rules_mark_text": "At the end of your turn, choose an unused category. If you cannot or do not want to score, scratch it; it is used and scores zero.",
    "rules_end_title": "End of the game",
    "rules_end_text": "The highest score wins when all active players fill their sheets, or when only one player can still catch the leader. Tied players share the win.",
    "rules_dice_note": "This app records scores; roll your dice separately.",
    "welcome": "Welcome to the Generala Scorekeeper",
    "player_name_hint": "Player Name",
    "player_default": "Player {n}",
    "new_game": "New Game",
    "load_game": "Load Game",
    "back_to_menu": "Back to Menu",
    "turn_of": "Turn of:",
    "select_color": "Select Color",
    "select_score": "Select Score",
    "error": "Error",
    "choose_language": "Choose Language",
    "confirm": "Confirm",
    "confirm_turn": "Are you sure you want to score on {target} while it is {current}'s turn?",
    "confirm_new_game": "This erases every score in the current game. Are you sure?",
    "yes": "Yes",
    "no": "No",
    "cancel": "Cancel",
    "clear_cell": "Clear",
    "max_players": "Maximum 10 players.",
    "min_players": "Minimum 2 players.",
    "no_saved_game": "No saved game found.",
    "category_header": "Category",
    "total": "Total",
    "confirm_eliminated_score": "Are you sure you want to score for {name} while eliminated?",
    "eliminated_badge": "ELIMINATED",
    "elimination_notice": "{name} has been eliminated and can no longer catch the leader.",
    "scratch": "Scratch",
    "end_game": "End of the Game",
    "winner_msg": "{name} won with {score} points!",
    "tie_msg": "Tie between {names} with {score} points!",
    "made": "Made",
    "served": "Served",
    "congrats": "Congratulations to the champion!",
    "congrats_tie": "Congratulations to the champions!",
    "eliminated": "Can no longer catch the leader",
    "close": "Close"
  }
};

/* Paleta de jugadores, tomada del Anotador para toda la FAMILIA:
   tonos apagados que funcionan como fondo de columna sin cansar la vista. */
const PLAYER_COLORS = {
  "navy":     "#2C3E50",
  "forest":   "#274E13",
  "burgundy": "#6A0D0D",
  "olive":    "#556B2F",
  "charcoal": "#36454F",
  "teal":     "#008080",
  "rust":     "#B7410E",
  "slate":    "#4A5568",
  "taupe":    "#8B7862",
  "moss":     "#4A5D23",
  "plum":     "#4A235A",
  "khaki":    "#6B5D3C",
  "sepia":    "#5C4033",
  "indigo":   "#3F3D75"
};

/* Equivalencias para las partidas guardadas con la paleta anterior. */
const LEGACY_COLORS = {
  "red": "burgundy", "blue": "navy", "green": "forest", "orange": "rust",
  "purple": "plum", "brown": "sepia", "magenta": "plum", "cyan": "teal",
  "yellow": "khaki", "deeppink": "burgundy", "gold": "khaki",
  "turquoise": "teal", "silver": "slate", "black": "charcoal"
};

const COLOR_NAMES = {
  "es": {"navy": "Azul Marino", "forest": "Verde Bosque", "burgundy": "Borgoña", "olive": "Oliva", "charcoal": "Carbón", "teal": "Verde Azulado", "rust": "Óxido", "slate": "Pizarra", "taupe": "Taupe", "moss": "Musgo", "plum": "Ciruela", "khaki": "Caqui", "sepia": "Sepia", "indigo": "Índigo"},
  "en": {"navy": "Navy", "forest": "Forest", "burgundy": "Burgundy", "olive": "Olive", "charcoal": "Charcoal", "teal": "Teal", "rust": "Rust", "slate": "Slate", "taupe": "Taupe", "moss": "Moss", "plum": "Plum", "khaki": "Khaki", "sepia": "Sepia", "indigo": "Indigo"}
};

const CATEGORIES = {
  "es": ["1", "2", "3", "4", "5", "6", "Escalera", "Full", "Póker", "Generala", "Doble Generala"],
  "en": ["1", "2", "3", "4", "5", "6", "Straight", "Full House", "Poker", "Generala", "Double Generala"]
};

/* Abreviaturas para pantallas angostas, como las usa el Anotador para toda
   la FAMILIA: en un celular los nombres largos comen el ancho del tablero. */
const CATEGORIES_SHORT = {
  "es": ["1", "2", "3", "4", "5", "6", "ESC.", "FULL.", "POK.", "GEN.", "GEN2"],
  "en": ["1", "2", "3", "4", "5", "6", "STR.", "FULL.", "POK.", "GEN.", "GEN2"]
};

/* Puntajes válidos por categoría.
   Los índices 0-5 (números 1 a 6) se calculan: valor del dado × cantidad (1 a 5).
   Las figuras tienen puntaje armado y servido. */
const FIGURE_SCORES = {
  6:  [{score: 20,  label: "made"},  {score: 25,  label: "served"}],
  7:  [{score: 30,  label: "made"},  {score: 35,  label: "served"}],
  8:  [{score: 40,  label: "made"},  {score: 45,  label: "served"}],
  9:  [{score: 50,  label: "made"}],
  10: [{score: 100, label: "made"}]
};
