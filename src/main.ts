import Phaser from 'phaser';
import { FIELD } from './tuning';

new Phaser.Game({ type: Phaser.AUTO, parent: 'game', ...FIELD, backgroundColor: '#0b0b0d' });
