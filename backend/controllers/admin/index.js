// Point d'entrée des contrôleurs admin, découpés par domaine
module.exports = {
  ...require('./dashboard'),
  ...require('./users'),
  ...require('./conducteurs'),
  ...require('./moderation'),
  ...require('./trajets'),
};
