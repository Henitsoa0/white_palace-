<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261207220000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Ajoute l’orientation des conversations de chat par service.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE conversation_chat ADD service VARCHAR(20) DEFAULT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE conversation_chat DROP service');
    }
}
