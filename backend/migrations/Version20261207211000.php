<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261207211000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Aligne les noms des index du chat sur ceux générés par Doctrine.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE conversation_chat RENAME INDEX UNIQ_CHAT_VISITOR_KEY TO UNIQ_B2E291B6154C430D');
        $this->addSql('ALTER TABLE conversation_chat RENAME INDEX IDX_CHAT_CLIENT TO IDX_B2E291B619EB6921');
        $this->addSql('ALTER TABLE message_chat RENAME INDEX IDX_CHAT_MESSAGE_CONVERSATION TO IDX_CC0869739AC0396');
        $this->addSql('ALTER TABLE message_chat RENAME INDEX IDX_CHAT_MESSAGE_STAFF TO IDX_CC08697326CA41A0');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE message_chat RENAME INDEX IDX_CC08697326CA41A0 TO IDX_CHAT_MESSAGE_STAFF');
        $this->addSql('ALTER TABLE message_chat RENAME INDEX IDX_CC0869739AC0396 TO IDX_CHAT_MESSAGE_CONVERSATION');
        $this->addSql('ALTER TABLE conversation_chat RENAME INDEX IDX_B2E291B619EB6921 TO IDX_CHAT_CLIENT');
        $this->addSql('ALTER TABLE conversation_chat RENAME INDEX UNIQ_B2E291B6154C430D TO UNIQ_CHAT_VISITOR_KEY');
    }
}
