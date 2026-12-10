import { io } from 'socket.io-client';

const incidentId =
  '3de592d3-054a-42d3-a1bc-5af09f95bec3';

const socket = io('http://localhost:4000', {
  auth: { 'org-id': 'flytbase' },
});

socket.on('connect', () => {
  console.log('Connected:', socket.id);
  socket.emit('incident:subscribe', incidentId);
});

socket.on('incident:participants', (data) => {
  console.log('Participants updated:', data);
});

socket.on('incident:error', (error) => {
  console.error('Incident error:', error);
});

socket.on('connect_error', (error) => {
  console.error('Connection error:', error.message);
});
