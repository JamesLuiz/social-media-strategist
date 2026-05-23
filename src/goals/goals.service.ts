import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';

@Injectable()
export class GoalsService {
  constructor(@InjectConnection() private readonly conn: Connection) {}

  async getGoals(userId: string) {
    const doc = await this.conn.collection('user_goals').findOne({ user_id: userId });
    return doc ?? { user_id: userId, goals_set: false };
  }
}
