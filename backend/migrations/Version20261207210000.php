<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261207210000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Corrige le nom de la colonne de mise à jour des conversations.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE conversation_chat CHANGE mis_a_jour_le mis_ajour_le DATETIME NOT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE conversation_chat CHANGE mis_ajour_le mis_a_jour_le DATETIME NOT NULL');
    }
}
