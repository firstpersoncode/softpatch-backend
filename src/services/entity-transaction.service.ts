import { ConflictException, Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

@Injectable()
export class EntityTransactionService {
  constructor(private readonly entityManager: EntityManager) {}

  async transaction<TypePayload>(
    transaction: (
      entityManager: EntityManager,
    ) => TypePayload | Promise<TypePayload>,
  ) {
    return this.entityManager
      .transaction(async (entityManager) => {
        return transaction(entityManager);
      })
      .catch((err) => {
        console.error(`Transaction failed {err=${err}}`);
        console.error(err);
        if (err.code == 'ER_DUP_ENTRY') {
          throw new ConflictException();
        }
        throw err;
      });
  }
}
