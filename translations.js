const TRANSLATIONS = {
  "es": {
    "home_welcome": "BIENVENIDOS AL ANOTADOR DE GENERALA",
    "home_title": "COMENZAR",
    "home_lang": "SELECCIONAR IDIOMA",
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
    "scratch": "Tachar",
    "end_game": "Fin del Juego",
    "winner_msg": "¡{name} ganó con {score} puntos!",
    "tie_msg": "¡Empate entre {names} con {score} puntos!",
    "made": "Armada",
    "served": "Servida"
  },
  "en": {
    "home_welcome": "WELCOME TO THE GENERALA SCOREKEEPER",
    "home_title": "START",
    "home_lang": "SELECT LANGUAGE",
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
    "scratch": "Scratch",
    "end_game": "End of the Game",
    "winner_msg": "{name} won with {score} points!",
    "tie_msg": "Tie between {names} with {score} points!",
    "made": "Made",
    "served": "Served"
  }
};

const COLOR_NAMES = {
  "es": {"red": "Rojo", "blue": "Azul", "green": "Verde", "orange": "Naranja", "purple": "Púrpura", "brown": "Marrón", "magenta": "Magenta", "cyan": "Cian", "yellow": "Amarillo", "deeppink": "Rosa", "gold": "Dorado", "turquoise": "Turquesa", "silver": "Plateado", "black": "Negro"},
  "en": {"red": "Red", "blue": "Blue", "green": "Green", "orange": "Orange", "purple": "Purple", "brown": "Brown", "magenta": "Magenta", "cyan": "Cyan", "yellow": "Yellow", "deeppink": "Deep Pink", "gold": "Gold", "turquoise": "Turquoise", "silver": "Silver", "black": "Black"}
};

const CATEGORIES = {
  "es": ["1", "2", "3", "4", "5", "6", "Escalera", "Full", "Póker", "Generala", "Doble Generala"],
  "en": ["1", "2", "3", "4", "5", "6", "Straight", "Full House", "Poker", "Generala", "Double Generala"]
};

/* Puntajes válidos por categoría.
   Los índices 0-5 (números 1 a 6) se calculan: valor del dado × cantidad (1 a 5).
   Las figuras tienen puntaje armado y servido. */
const FIGURE_SCORES = {
  6:  [{score: 20,  label: "made"},  {score: 25,  label: "served"}],
  7:  [{score: 30,  label: "made"},  {score: 35,  label: "served"}],
  8:  [{score: 40,  label: "made"},  {score: 45,  label: "served"}],
  9:  [{score: 50,  label: "made"},  {score: 60,  label: "served"}],
  10: [{score: 100, label: "made"}]
};
