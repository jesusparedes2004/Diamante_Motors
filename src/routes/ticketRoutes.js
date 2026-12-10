const express = require('express');
const router = express.Router();
const ticketController = require('../controllers/ticketController');

// Rutas de tickets
router.get('/tickets', ticketController.getTickets);
router.get('/tickets/stats', ticketController.getEstadisticas);
router.get('/tickets/:id', ticketController.getTicketById);
router.post('/tickets', ticketController.createTicket);
router.patch('/tickets/:id', ticketController.updateTicket);
router.delete('/tickets/:id', ticketController.deleteTicket);

// Rutas de mensajes
router.get('/tickets/:id/mensajes', ticketController.getMensajesTicket);
router.post('/tickets/:id/mensajes', ticketController.enviarMensaje);
router.put('/tickets/:id/autorizar-escritura', ticketController.autorizarEscritura);

module.exports = router;
