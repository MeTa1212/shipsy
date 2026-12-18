import bcrypt from 'bcryptjs';
import { transaction } from '../config/db.js';

const shops = [
  ['Orange Basket', 'Dharampeth', 21.139, 79.064],
  ['Fresh Market', 'Sitabuldi', 21.145, 79.084],
  ['Daily Mart', 'Sadar', 21.166, 79.079],
  ['Green Grocer', 'Dhantoli', 21.133, 79.083],
  ['Spice Kitchen', 'Mahal', 21.146, 79.106],
];
const names = [
  'Asha Rao',
  'Amit Patil',
  'Riya Shah',
  'Kabir Jain',
  'Priya Roy',
  'Nikhil Das',
  'Anita Sen',
  'Suraj Joshi',
  'Neha Kale',
  'Ravi Kumar',
];

export async function seed() {
  return transaction(async (db) => {
    const marker = await db.query(
      "INSERT INTO seed_runs VALUES ('nagpur-v1') ON CONFLICT DO NOTHING",
    );
    if (!marker.rowCount) return;
    const stores = [],
      riders = [];
    for (const [name, area, lat, lng] of shops) {
      const {
        rows: [store],
      } = await db.query(
        'INSERT INTO stores(name,address,lat,lng) VALUES ($1,$2,$3,$4) RETURNING id',
        [name, area + ', Nagpur', lat, lng],
      );
      stores.push(store.id);
    }
    async function account(name, login, role) {
      const hash = await bcrypt.hash(
        role === 'admin' ? 'AdminDemo42!' : 'RiderDemo42!',
        10,
      );
      return (
        await db.query(
          'INSERT INTO users(name,email,password_hash,role) VALUES ($1,$2,$3,$4) RETURNING id',
          [name, login + '@example.com', hash, role],
        )
      ).rows[0].id;
    }
    await account('Meera Jain', 'admin', 'admin');
    for (const [i, name] of names.entries()) {
      const user = await account(name, 'rider' + (i + 1), 'rider');
      const [, , lat, lng] = shops[i % 5];
      const {
        rows: [r],
      } = await db.query(
        'INSERT INTO riders(user_id,lat,lng) VALUES ($1,$2,$3) RETURNING id',
        [user, lat + (i < 5 ? 0.007 : -0.011), lng + (i < 5 ? 0.005 : -0.009)],
      );
      riders.push(r.id);
    }
    for (let i = 0; i < 210; i++) {
      const status =
        i < 200
          ? i % 8
            ? 'delivered'
            : 'cancelled'
          : i < 204
            ? 'picked_up'
            : i < 207
              ? 'rider_assigned'
              : i === 207
                ? 'accepted'
                : 'placed';
      const [, , lat, lng] = shops[i % 5];
      const start =
        Date.now() - (i < 200 ? (201 - i) * 1800000 : i < 207 ? 60000 : 10000);
      const time = (seconds) => new Date(start + seconds * 1000);
      const active = ['picked_up', 'rider_assigned', 'delivered'].includes(
        status,
      );
      await db.query(
        `INSERT INTO orders(store_id,customer_name,customer_lat,customer_lng,amount,status,rider_id,created_at,accepted_at,assigned_at,picked_up_at,delivered_at,cancelled_at)
 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
        [
          stores[i % 5],
          ['Isha', 'Manav', 'Dev', 'Anjali', 'Shreya', 'Ajay', 'Mohan'][i % 7] +
            ' ' +
            ['Gupta', 'Sharma', 'Pawar'][i % 3],
          lat - 0.016 + (i % 4) * 0.002,
          lng + 0.014,
          120 + i * 3,
          status,
          active ? riders[i % 10] : null,
          time(0),
          active || status === 'accepted' ? time(4) : null,
          active ? time(6) : null,
          ['picked_up', 'delivered'].includes(status) ? time(31) : null,
          status === 'delivered' ? time(800) : null,
          status === 'cancelled' ? time(120) : null,
        ],
      );
    }
  });
}
