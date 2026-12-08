import { INestApplication } from "@nestjs/common"
import { SqliteService } from "../database/sqlite.service";
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';

describe('POST /transactions/purchase', () => {
    let app: INestApplication;
    let sqlite: SqliteService;
    let userId: number;
    let gameStockId: number;
    let gameWithoutStockId: number;
    let keyId: number;
    const keyCode = 'TEST-KEYCODE-AAAAA-BBBBB';

    beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
    sqlite = app.get(SqliteService);

    const user = await sqlite.run(
      'INSERT INTO users (username, email, role) VALUES (?, ?, ?)',
      ['test_user', 'test_user@gmail.com', 'USER'],
    );
    userId = user.lastID;

    const game = await sqlite.run(
      'INSERT INTO games (name, description, price) VALUES (?, ?, ?)',
      ['Game with Stock', 'Game with stock', 100000],
    );
    gameStockId = game.lastID;

    const key = await sqlite.run(
      'INSERT INTO game_keys (game_id, key_code, status) VALUES (?, ?, ?)',
      [gameStockId, keyCode, 'AVAILABLE'],
    );
    keyId = key.lastID;

    const gameNoStock = await sqlite.run(
      'INSERT INTO games (name, description, price) VALUES (?, ?, ?)',
      ['OutofStockGame', 'Game that is out of stock', 100000],
    );
    gameWithoutStockId = gameNoStock.lastID;
  });

    afterAll(async () => {
        await sqlite.run('DELETE FROM transactions WHERE user_id = ?', [userId]);
        await sqlite.run('DELETE FROM game_keys WHERE game_id IN (?, ?)', [
        gameStockId,
        gameWithoutStockId,
        ]);
        await sqlite.run('DELETE FROM games WHERE id IN (?, ?)', [
        gameStockId,
        gameWithoutStockId,
        ]);
        await sqlite.run('DELETE FROM users WHERE id = ?', [userId]);
        await app.close();
    });

    it('a. successful purchase', async () => {
        const res = await request(app.getHttpServer())
        .post('/transactions/purchase')
        .send({ userId, gameId: gameStockId });

        expect(res.status).toBe(201);
        expect(res.body.key).toBe(keyCode);

        const rows = await sqlite.all<any>(
        'SELECT status FROM game_keys WHERE id = ?',
        [keyId],
        );
        expect(rows[0].status).toBe('SOLD');
    });

    it('b. Out of Stock Validation (400)', async () => {
        const before = await sqlite.all<any>(
        'SELECT COUNT(*) AS c FROM transactions',
        );

        const res = await request(app.getHttpServer())
        .post('/transactions/purchase')
        .send({ userId, gameId: gameWithoutStockId });

        const after = await sqlite.all<any>(
        'SELECT COUNT(*) AS c FROM transactions',
        );

        expect(res.status).toBe(400);
        expect(after[0].c).toBe(before[0].c);
    });

    it('c. Not Found Game (404)', async () => {
        const res = await request(app.getHttpServer())
        .post('/transactions/purchase')
        .send({ userId, gameId: 123456 });

        expect(res.status).toBe(404);
    });
});