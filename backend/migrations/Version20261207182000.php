<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261207182000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Création des conversations et messages du chat d’assistance.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE conversation_chat (id INT AUTO_INCREMENT NOT NULL, client_id INT DEFAULT NULL, cle_visiteur_hash VARCHAR(64) DEFAULT NULL, nom_contact VARCHAR(100) DEFAULT NULL, email_contact VARCHAR(180) DEFAULT NULL, statut VARCHAR(20) NOT NULL, cree_le DATETIME NOT NULL, mis_a_jour_le DATETIME NOT NULL, UNIQUE INDEX UNIQ_CHAT_VISITOR_KEY (cle_visiteur_hash), INDEX IDX_CHAT_CLIENT (client_id), INDEX IDX_CHAT_ACTIVITY (mis_a_jour_le), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE message_chat (id INT AUTO_INCREMENT NOT NULL, conversation_id INT NOT NULL, repondu_par_id INT DEFAULT NULL, auteur VARCHAR(20) NOT NULL, contenu LONGTEXT NOT NULL, date_envoi DATETIME NOT NULL, INDEX IDX_CHAT_MESSAGE_CONVERSATION (conversation_id), INDEX IDX_CHAT_MESSAGE_STAFF (repondu_par_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('ALTER TABLE conversation_chat ADD CONSTRAINT FK_CHAT_CLIENT FOREIGN KEY (client_id) REFERENCES utilisateur (id) ON DELETE SET NULL');
        $this->addSql('ALTER TABLE message_chat ADD CONSTRAINT FK_CHAT_MESSAGE_CONVERSATION FOREIGN KEY (conversation_id) REFERENCES conversation_chat (id) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE message_chat ADD CONSTRAINT FK_CHAT_MESSAGE_STAFF FOREIGN KEY (repondu_par_id) REFERENCES utilisateur (id) ON DELETE SET NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE message_chat DROP FOREIGN KEY FK_CHAT_MESSAGE_CONVERSATION');
        $this->addSql('ALTER TABLE message_chat DROP FOREIGN KEY FK_CHAT_MESSAGE_STAFF');
        $this->addSql('ALTER TABLE conversation_chat DROP FOREIGN KEY FK_CHAT_CLIENT');
        $this->addSql('DROP TABLE message_chat');
        $this->addSql('DROP TABLE conversation_chat');
    }
}
