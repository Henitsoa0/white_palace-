import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Copy, MessageCircle, Send, X } from 'lucide-react';
import { api, getChatToken, setChatToken } from '../api';
import { useAuth } from '../auth/AuthContext';

const entetesChat = (cle) => cle ? { 'X-Chat-Token': cle } : {};
const formaterCode = (code) => (code ?? '').replace(/-/g, '').match(/.{1,4}/g)?.join('-') ?? '';
const normaliserCode = (code) => (code ?? '').replace(/[-\s]/g, '').toUpperCase();
const estCodeRecuperation = (code) => /^[0-9A-HJKMNP-TV-Z]{20}$/.test(normaliserCode(code));
const SERVICES_CHAT = [
  { valeur: 'RECEPTION', libelle: 'Réception · réservation ou séjour' },
  { valeur: 'RESTAURANT', libelle: 'Restaurant · repas ou table' },
  { valeur: 'GENERAL', libelle: 'Autre demande' },
];

export function ChatBulle() {
  const { utilisateur, estPersonnel } = useAuth();
  const [ouvert, setOuvert] = useState(false);
  const [cleChat, setCleChat] = useState(getChatToken);
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [faq, setFaq] = useState([]);
  const [texte, setTexte] = useState('');
  const [codeSaisi, setCodeSaisi] = useState('');
  const [codeRecuperation, setCodeRecuperation] = useState(() => {
    const cle = getChatToken();
    return estCodeRecuperation(cle) ? normaliserCode(cle) : '';
  });
  const [copieConfirmee, setCopieConfirmee] = useState(false);
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [chargement, setChargement] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [orientation, setOrientation] = useState(false);
  const [erreur, setErreur] = useState('');
  const [stockageIndisponible, setStockageIndisponible] = useState(false);
  const listeRef = useRef(null);

  const chargerConversation = useCallback(async () => {
    try {
      const resultat = await api.get('/api/chat/conversation', { headers: entetesChat(cleChat) });
      setConversation(resultat.conversation);
      setMessages(resultat.messages ?? []);
      if (resultat.cleVisiteur) {
        setCleChat(resultat.cleVisiteur);
        setCodeRecuperation(resultat.cleVisiteur);
        if (!setChatToken(resultat.cleVisiteur)) setStockageIndisponible(true);
      }
      setErreur('');
    } catch (e) {
      setErreur(e.message);
      if (e.status === 403 || e.status === 404) {
        setCleChat(null);
        setCodeRecuperation('');
        setConversation(null);
        setMessages([]);
        if (!setChatToken(null)) setStockageIndisponible(true);
      }
    } finally {
      setChargement(false);
    }
  }, [cleChat]);

  useEffect(() => {
    if (!ouvert) return undefined;
    setChargement(true);
    chargerConversation();
    api.get('/api/faq')
      .then(setFaq)
      .catch((e) => setErreur(e.message));
    const intervalle = window.setInterval(chargerConversation, 5000);
    return () => window.clearInterval(intervalle);
  }, [ouvert, chargerConversation]);

  useEffect(() => {
    if (listeRef.current) {
      listeRef.current.scrollTop = listeRef.current.scrollHeight;
    }
  }, [messages, ouvert]);

  const envoyerMessage = async (contenu) => {
    const message = (contenu ?? texte).trim();
    if (!message || envoi) return;

    setEnvoi(true);
    setErreur('');
    try {
      const resultat = await api.post('/api/chat/messages', {
        message,
        nom: nom.trim(),
        email: email.trim(),
      }, { headers: entetesChat(cleChat) });
      setConversation(resultat.conversation);
      setMessages(resultat.messages ?? []);
      if (resultat.cleVisiteur) {
        setCleChat(resultat.cleVisiteur);
        setCodeRecuperation(resultat.cleVisiteur);
        if (!setChatToken(resultat.cleVisiteur)) setStockageIndisponible(true);
      }
      setTexte('');
    } catch (e) {
      setErreur(e.message);
    } finally {
      setEnvoi(false);
    }
  };

  const choisirService = async (service) => {
    if (orientation) return;
    setOrientation(true);
    setErreur('');
    try {
      const resultat = await api.post('/api/chat/service', { service }, { headers: entetesChat(cleChat) });
      setConversation(resultat.conversation);
      setMessages(resultat.messages ?? []);
      if (resultat.cleVisiteur) {
        setCleChat(resultat.cleVisiteur);
        setCodeRecuperation(resultat.cleVisiteur);
        if (!setChatToken(resultat.cleVisiteur)) setStockageIndisponible(true);
      }
    } catch (e) {
      setErreur(e.message);
    } finally {
      setOrientation(false);
    }
  };

  const recupererConversation = async (e) => {
    e.preventDefault();
    const code = normaliserCode(codeSaisi);
    if (!estCodeRecuperation(code)) {
      setErreur('Le code doit contenir 20 caractères (chiffres et lettres A à Z, sans I, L, O ou U).');
      return;
    }

    setChargement(true);
    setErreur('');
    try {
      const resultat = await api.get('/api/chat/conversation', { headers: entetesChat(code) });
      if (!resultat.conversation) {
        setErreur('Aucune conversation ne correspond à ce code.');
        return;
      }
      setCleChat(code);
      setCodeRecuperation(code);
      if (!setChatToken(code)) setStockageIndisponible(true);
      setConversation(resultat.conversation);
      setMessages(resultat.messages ?? []);
      setCodeSaisi('');
    } catch (e2) {
      setErreur(e2.message);
    } finally {
      setChargement(false);
    }
  };

  const copierCode = async () => {
    try {
      await navigator.clipboard.writeText(formaterCode(codeRecuperation));
      setCopieConfirmee(true);
      window.setTimeout(() => setCopieConfirmee(false), 2500);
    } catch {
      setErreur('La copie automatique a échoué. Sélectionnez et copiez le code affiché.');
    }
  };

  if (estPersonnel) return null;

  return (<>
    {ouvert && <section className="fixed bottom-24 right-4 z-[70] flex h-[min(620px,75vh)] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-[#DCE8ED] bg-white shadow-2xl" aria-label="Assistance par chat">
      <header className="flex items-center justify-between bg-[#173C4D] px-4 py-3 text-white">
        <div>
          <h2 className="font-semibold">Assistance White Palace</h2>
          <p className="text-xs text-white/75">Posez votre question, nous sommes là pour vous aider.</p>
        </div>
        <button type="button" onClick={() => setOuvert(false)} aria-label="Fermer le chat" className="rounded-full p-2 hover:bg-white/10">
          <X className="h-5 w-5"/>
        </button>
      </header>

      <p className="border-b border-[#DCE8ED] bg-[#F8FAFC] px-4 py-2 text-[11px] text-[#536E7B]">
        {utilisateur
          ? 'Votre conversation est liée à votre compte et sera retrouvée après connexion.'
          : 'Gardez votre code de récupération pour retrouver cette conversation depuis un autre navigateur ou appareil.'}
      </p>

      {codeRecuperation && !utilisateur && <div className="flex items-center justify-between gap-2 border-b border-[#DCE8ED] bg-[#EBF3F6] px-4 py-2">
        <div className="min-w-0">
          <p className="text-[10px] text-[#536E7B]">À garder pour retrouver le chat ailleurs</p>
          <p className="select-all font-mono text-sm font-bold tracking-wider text-[#173C4D]" aria-label="Code de récupération">{formaterCode(codeRecuperation)}</p>
        </div>
        <button type="button" onClick={copierCode} className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#B8D1DC] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#256079] hover:bg-[#F8FAFC]">
          <Copy className="h-3 w-3"/>{copieConfirmee ? 'Copié' : 'Copier'}
        </button>
      </div>}

      <div ref={listeRef} className="flex-1 space-y-3 overflow-y-auto bg-[#F8FAFC] p-4" aria-live="polite">
        {chargement && messages.length === 0 && <p className="text-sm text-[#536E7B]">Chargement de la conversation…</p>}
        {!chargement && messages.length === 0 && <div className="max-w-[95%] space-y-2 rounded-2xl rounded-tl-sm bg-white p-3 text-sm shadow-sm">
          <p>Bonjour ! Choisissez une question fréquente ou écrivez-nous.</p>
        </div>}
        {messages.map((m) => (<div key={m.id} className={`max-w-[88%] whitespace-pre-wrap rounded-2xl p-3 text-sm ${m.auteur === 'VISITEUR' ? 'ml-auto rounded-tr-sm bg-[#256079] text-white' : 'rounded-tl-sm bg-white text-[#173C4D] shadow-sm'}`}>
          {m.contenu}
          <time className={`mt-1 block text-[10px] ${m.auteur === 'VISITEUR' ? 'text-white/70' : 'text-[#78909C]'}`} dateTime={m.date}>
            {new Date(m.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
          </time>
        </div>))}
        {conversation?.statut === 'EN_ATTENTE' && !conversation.service && <div className="space-y-2 rounded-xl border border-[#DCE8ED] bg-white p-3">
          <p className="text-xs text-[#536E7B]">Pour transmettre votre demande à la bonne équipe, choisissez un service :</p>
          {SERVICES_CHAT.map((service) => <button
            key={service.valeur}
            type="button"
            onClick={() => choisirService(service.valeur)}
            disabled={orientation}
            className="block w-full rounded-lg border border-[#B8D1DC] px-3 py-2 text-left text-xs text-[#256079] hover:bg-[#EBF3F6] disabled:opacity-50"
          >{service.libelle}</button>)}
        </div>}
        {messages.length === 0 && faq.slice(0, 4).map((question) => (<button
          key={question.id}
          type="button"
          onClick={() => envoyerMessage(question.question)}
          disabled={envoi}
          className="block rounded-full border border-[#B8D1DC] bg-white px-3 py-2 text-left text-xs text-[#256079] hover:bg-[#EBF3F6] disabled:opacity-50"
        >{question.question}</button>))}
        {!utilisateur && !conversation && !cleChat && <details className="rounded-xl border border-[#DCE8ED] bg-white p-3 text-xs text-[#536E7B]">
          <summary className="cursor-pointer font-medium text-[#256079]">J’ai déjà un code de récupération</summary>
          <form onSubmit={recupererConversation} className="mt-2 space-y-2">
            <label htmlFor="chat-recovery-code">Saisissez le code sauvegardé</label>
            <input
              id="chat-recovery-code"
              value={codeSaisi}
              onChange={(e) => setCodeSaisi(e.target.value.toUpperCase())}
              maxLength={24}
              autoComplete="off"
              placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
              className="w-full rounded-lg border border-[#DCE8ED] px-3 py-2 font-mono uppercase tracking-wider"
            />
            <button type="submit" disabled={chargement || !codeSaisi.trim()} className="rounded-full bg-[#256079] px-3 py-1.5 font-medium text-white hover:bg-[#1D4F64] disabled:opacity-50">
              {chargement ? 'Recherche…' : 'Retrouver ma conversation'}
            </button>
          </form>
        </details>}
        {stockageIndisponible && <p className="text-xs text-[#8A6414]">La conversation restera accessible sur cette page, mais ce navigateur ne peut pas la mémoriser pour votre prochaine visite.</p>}
      </div>

      <div className="space-y-2 border-t border-[#DCE8ED] p-3">
        {erreur && <p role="alert" className="text-xs text-[#9B2C2C]">{erreur}</p>}
        {!utilisateur && <details className="text-xs text-[#536E7B]">
          <summary className="cursor-pointer">Laisser mes coordonnées (facultatif)</summary>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <input maxLength={100} value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nom" aria-label="Votre nom" className="min-w-0 rounded-lg border border-[#DCE8ED] px-2 py-1.5"/>
            <input maxLength={180} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-mail" aria-label="Votre adresse e-mail" className="min-w-0 rounded-lg border border-[#DCE8ED] px-2 py-1.5"/>
          </div>
        </details>}
        <form onSubmit={(e) => { e.preventDefault(); envoyerMessage(); }} className="flex items-end gap-2">
          <textarea
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); envoyerMessage(); } }}
            maxLength={2000}
            rows={2}
            placeholder="Écrivez votre message…"
            aria-label="Votre message"
            className="min-w-0 flex-1 resize-none rounded-xl border border-[#DCE8ED] px-3 py-2 text-sm text-[#173C4D] focus:border-[#256079] focus:outline-none"
          />
          <button type="submit" disabled={envoi || !texte.trim()} aria-label="Envoyer le message" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#256079] text-white hover:bg-[#1D4F64] disabled:opacity-50">
            <Send className="h-4 w-4"/>
          </button>
        </form>
        <p className="text-[10px] text-[#78909C]">Les messages sont conservés pour permettre le suivi de votre demande.</p>
      </div>
    </section>}

    <button
      type="button"
      onClick={() => setOuvert((valeur) => !valeur)}
      aria-label={ouvert ? 'Fermer le chat' : 'Ouvrir le chat d’assistance'}
      aria-expanded={ouvert}
      className="fixed bottom-5 right-5 z-[70] flex h-14 w-14 items-center justify-center rounded-full bg-[#256079] text-white shadow-xl transition hover:scale-105 hover:bg-[#1D4F64]"
    >
      {ouvert ? <X className="h-6 w-6"/> : <MessageCircle className="h-6 w-6"/>}
    </button>
  </>);
}
