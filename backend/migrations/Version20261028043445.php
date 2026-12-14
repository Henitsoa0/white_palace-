<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261028043445 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE jeton_reinitialisation (id INT AUTO_INCREMENT NOT NULL, jeton_hash VARCHAR(64) NOT NULL, expire_le DATETIME NOT NULL, utilise TINYINT NOT NULL, utilisateur_id INT NOT NULL, UNIQUE INDEX UNIQ_711FCE5D1E1E10D6 (jeton_hash), INDEX IDX_711FCE5DFB88E14F (utilisateur_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('ALTER TABLE jeton_reinitialisation ADD CONSTRAINT FK_711FCE5DFB88E14F FOREIGN KEY (utilisateur_id) REFERENCES utilisateur (id) ON DELETE CASCADE');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE jeton_reinitialisation DROP FOREIGN KEY FK_711FCE5DFB88E14F');
        $this->addSql('DROP TABLE jeton_reinitialisation');
    }
}
