const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { createEvaluation, getEvaluationsConducteur, getPendingEvaluations, getMesEvaluations } = require('../controllers/evaluationController');

router.post('/', verifyToken, createEvaluation);
router.get('/mes-evaluations', verifyToken, getMesEvaluations);
router.get('/pending', verifyToken, getPendingEvaluations);
router.get('/conducteur/:id', getEvaluationsConducteur);

module.exports = router;
