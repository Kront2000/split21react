import Card from '@/src/components/shared/Card/Card';
import styles from './Game.module.css'
import Background from '@/src/components/shared/Background/Background'
import Button from '@/src/components/shared/Button/Button';
import Take from '@/src/components/icons/Take';
import Exit from '@/src/components/icons/Exit';
import Enemy from '@/src/components/shared/Enemy/Enemy';
import GameOverModal from '@/src/components/game/GameOverModal/GameOverModal';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as cookie from '@/src/utils/cookie';
import { useNavigate } from 'react-router';
import LoadingOverModal from '@/src/components/game/LoadingOverModal/LoadingOverModal';
import where from '@/src/assets/image/where.jpg'
import useToast from '@/src/stores/toast'
import cardAnimation from '@/src/components/shared/Loader/Loader.module.css'

interface Card {
    id: number;
    name: "6" | "7" | "8" | "9" | "10" | "J" | "Q" | "K" | "T";
    suit: "diamonds" | "peaks" | "clubs" | "hearts";
    value: number;
}

interface modalMessage {
    message: string
}

export default function PVPGame() {
    const wsRef = useRef<WebSocket>(null)
    const revealTimersRef = useRef<number[]>([])
    const type = "pvp"
    const [enemyName, setEnemyName] = useState<undefined | string>(undefined)
    const [enemyRating, setEnemyRating] = useState<undefined | string>(undefined)
    const [enemyId, setEnemyId] = useState<number>()
    const [gameId, setGameId] = useState<number>()
    const [reportOpen, setReportOpen] = useState(false)
    const [reportReason, setReportReason] = useState("")
    const [reportSent, setReportSent] = useState(false)
    const [pvpBlocked, setPvpBlocked] = useState(false)
    const toast = useToast().add
    let navigate = useNavigate();
    const [connectionKey, setConnectionKey] = useState(0)

    function clearRevealTimers() {
        revealTimersRef.current.forEach((timer) => window.clearTimeout(timer))
        revealTimersRef.current = []
    }

    useEffect(() => {
        console.log(cookie.getCookie("accessToken"))
        console.log(document.cookie)
        const url = cookie.getCookie("accessToken") ? import.meta.env.VITE_SERVER_URL + "?token=" + cookie.getCookie("accessToken") + "&type=" + type : import.meta.env.VITE_SERVER_URL + "?type=" + type
        let socket = new WebSocket(url)
        wsRef.current = socket

        socket.onopen = () => {
            if (wsRef.current !== socket) return
            setShowFoundedOverModal(true)
            console.log("Успешное подключение к севреру")
        }
        socket.onclose = (event) => {
            if (wsRef.current !== socket) return
            wsRef.current = null
            console.log("Соединение разорвано")
            setShowFoundedOverModal(false)
            if (event.code === 4003) {
                setPvpBlocked(true)
            }
        }
        socket.onmessage = (message) => {
            if (wsRef.current !== socket) return
            const parseMessage = JSON.parse(message.data)
            console.log(parseMessage)
            if (parseMessage.whoseTurn) {
                setWhoseTurn(parseMessage.whoseTurn)
            }
            if (parseMessage.info) {
                if (parseMessage.info === "enemy dicsonected") {
                    setEnemyIsLeave(true)
                }
            }
            if (parseMessage.enemyName) {
                console.log(parseMessage.enemyName)
                setEnemyName(parseMessage.enemyName)
                if (parseMessage.enemyRating) {
                    setEnemyRating(parseMessage.enemyRating)
                }
            }
            if (parseMessage.enemyId) setEnemyId(parseMessage.enemyId)
            if (parseMessage.gameId) setGameId(parseMessage.gameId)
            if (parseMessage.enemyMessage) {
                setMessage(parseMessage.enemyMessage)
            }
            if (typeof parseMessage.countOfDeckEnemy === "number") {
                setEnemyCards(Array.from({ length: parseMessage.countOfDeckEnemy }, () => ({
                    revealed: false
                })))
            }
            if (parseMessage.userDeck) {
                setUserDeck(parseMessage.userDeck)
            }
            if (parseMessage.countMainDeck) {
                setCountMainDeck(parseMessage.countMainDeck)
            }
            if (parseMessage.info) {
                if (parseMessage.info == "enemy is founded") {
                    setShowFoundedOverModal(false)
                }
            }
            if (parseMessage.winMessage) {
                clearRevealTimers()
                const enemyDeck: Card[] = Array.isArray(parseMessage.enemyDeck) ? parseMessage.enemyDeck : []
                setEnemyCards(enemyDeck.map((card) => ({ card, revealed: false })))
                setModalMessage({ message: parseMessage.winMessage })
                setIsGameFinished(true)
                setActiveRevealCard(null)

                if (enemyDeck.length === 0) {
                    setShowModal(true)
                } else {
                    const revealDelay = 1100
                    enemyDeck.forEach((_, index) => {
                        const startDelay = index * revealDelay
                        revealTimersRef.current.push(window.setTimeout(() => {
                            setActiveRevealCard(index)
                        }, startDelay))
                        revealTimersRef.current.push(window.setTimeout(() => {
                            setEnemyCards((cards) => cards.map((card, cardIndex) => (
                                cardIndex === index ? { ...card, revealed: true } : card
                            )))
                        }, startDelay + 800))
                        revealTimersRef.current.push(window.setTimeout(() => {
                            setActiveRevealCard((activeCard) => activeCard === index ? null : activeCard)
                        }, startDelay + 1000))
                    })
                    revealTimersRef.current.push(window.setTimeout(() => {
                        setShowModal(true)
                    }, enemyDeck.length * revealDelay + 500))
                }
            }
        }
        return () => {
            clearRevealTimers()
            if (wsRef.current === socket) {
                wsRef.current = null
            }
            socket.close();
        }

    }, [connectionKey])
    const send = useCallback((data: "take" | "pass" | "start") => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            console.log(wsRef.current)
            wsRef.current.send(JSON.stringify({ event: data }))
        }
    }, [])

    function searchForNewGame() {
        clearRevealTimers()
        setUserDeck([])
        setEnemyCards([])
        setActiveRevealCard(null)
        setIsGameFinished(false)
        setMessage('')
        setShowModal(false)
        setWhoseTurn('start')
        setCountMainDeck(0)
        setEnemyName(undefined)
        setEnemyRating(undefined)
        setEnemyId(undefined)
        setGameId(undefined)
        setReportSent(false)
        setReportReason("")
        setReportOpen(false)
        setEnemyIsLeave(false)
        setShowFoundedOverModal(true)
        setConnectionKey((key) => key + 1)
    }

    const [userDeck, setUserDeck] = useState<Card[]>([])
    const [enemyCards, setEnemyCards] = useState<{ card?: Card; revealed: boolean }[]>([])
    const [activeRevealCard, setActiveRevealCard] = useState<number | null>(null)
    const [isGameFinished, setIsGameFinished] = useState(false)
    const [modalMessage, setModalMessage] = useState<modalMessage>({ message: "" });
    const [message, setMessage] = useState('');
    const [showModal, setShowModal] = useState(false)
    const [whoseTurn, setWhoseTurn] = useState("user")
    const [countMainDeck, setCountMainDeck] = useState(0)
    const [showFoundedOverModal, setShowFoundedOverModal] = useState(false)
    const [enemyisLeave, setEnemyIsLeave] = useState(false)

    async function submitReport(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (!gameId || !reportReason.trim()) return
        try {
            const response = await fetch(import.meta.env.VITE_SERVER_URL + "/reports", {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ gameId, reason: reportReason })
            })
            const message = await response.text()
            if (!response.ok) {
                toast(message, "error")
                return
            }
            setReportSent(true)
            setReportOpen(false)
            toast("Жалоба отправлена администратору.", "success")
        } catch {
            toast("Не удалось отправить жалобу.", "error")
        }
    }

    return (
        <div className={styles.screen}>
            <Background speed="10000s" opacity="40%" />
            <GameOverModal
                show={showModal}
                message={modalMessage.message}
            >
                <div className={styles['game-result-cards']}>
                    <div className={styles['game-result-deck']}>
                        <p className={styles.text}>Ваши карты</p>
                        <div className={styles['game-result-deck__cards']}>
                            {userDeck.map((card) => (
                                <Card
                                    key={card.id}
                                    nominal={card.name}
                                    suit={card.suit}
                                    className={styles['game-result-card']}
                                />
                            ))}
                        </div>
                    </div>
                    <div className={styles['game-result-deck']}>
                        <p className={styles.text}>Карты соперника</p>
                        <div className={styles['game-result-deck__cards']}>
                            {enemyCards.map(({ card }) => card && (
                                <Card
                                    key={card.id}
                                    nominal={card.name}
                                    suit={card.suit}
                                    className={styles['game-result-card']}
                                />
                            ))}
                        </div>
                    </div>
                </div>
                <Button onClick={searchForNewGame}>Начать заново</Button>
                <Button to="/rules">Правила</Button>
            </GameOverModal>
            <GameOverModal show={enemyisLeave} message={"Противник вышел из игры"} onClick={() => navigate("/")} img={where}>
                <Button onClick={() => navigate("/")}>Вернуться в меню</Button>
            </GameOverModal>
            <LoadingOverModal show={showFoundedOverModal} message='Ищем соперника...' />
            <GameOverModal show={pvpBlocked} message="Ваш аккаунт заблокирован в PvP." onClick={() => navigate("/")}>
                <Button onClick={() => navigate("/")}>Вернуться в меню</Button>
            </GameOverModal>
            {enemyId && gameId && whoseTurn !== "start" && whoseTurn !== "waiting" && !reportSent && (
                <Button
                    onClick={() => setReportOpen(true)}
                    style={{ position: "absolute", top: 16, right: 16, width: "auto", zIndex: 2 }}
                    color="error"
                >
                    Пожаловаться
                </Button>
            )}
            {reportOpen && (
                <div className={styles["report-overlay"]} onClick={() => setReportOpen(false)}>
                    <form className={styles["report-modal"]} onClick={(event) => event.stopPropagation()} onSubmit={submitReport}>
                        <h2>Жалоба на {enemyName}</h2>
                        <textarea
                            value={reportReason}
                            onChange={(event) => setReportReason(event.target.value)}
                            placeholder="Опишите причину жалобы"
                            maxLength={1000}
                            minLength={3}
                            required
                        />
                        <Button type="submit" color="error">Отправить жалобу</Button>
                        <Button type="button" onClick={() => setReportOpen(false)}>Отмена</Button>
                    </form>
                </div>
            )}

            <div className={styles['game-palce']}>
                <div className={styles['user-zone']}>
                    <div className={styles['user-zone__card-grid']}>
                        {enemyCards.map((enemyCard, index) => (
                            <Card
                                key={index}
                                side={enemyCard.revealed ? 'front' : 'back'}
                                nominal={enemyCard.card?.name}
                                suit={enemyCard.card?.suit}
                                className={`${cardAnimation.card} ${activeRevealCard === index ? cardAnimation.spin : ''}`}
                                style={{
                                    transition: activeRevealCard === index ? 'all 1s ease-in' : 'none',
                                    transform: activeRevealCard === index ? 'rotate(1080deg)' : undefined
                                }}
                            />
                        ))}
                    </div>
                    {whoseTurn !== 'start' && whoseTurn !== 'waiting' && <Enemy name={enemyName} rating={enemyRating} message={message} />}
                </div>

                <div className={styles['user-zone']}>
                    <div className={styles['info-container']}>
                        <div className={styles['info-container__info']}>
                            <Card side='back' />
                            <div className={styles['info-container__text-container']}>
                                <p onClick={() => { setShowModal(true) }} className={styles.text}>Ваш ход</p>
                                <p onClick={() => { console.log(showModal) }} className={styles.text}>В колоде {countMainDeck} карты</p>
                            </div>
                        </div>
                        <div className={styles['info-container__buttons-container']}>
                            {whoseTurn == 'user' && !isGameFinished && <Button onClick={() => { send("take") }} color="succes" afterIcon={<Take />}>Взять карту</Button>}
                            {whoseTurn == 'user' && !isGameFinished && <Button onClick={() => { send("pass") }} color="error" afterIcon={<Exit />}>Хватит</Button>}
                            {whoseTurn == 'start' && <Button onClick={() => { send("start"); setWhoseTurn("waiting") }} color="succes" >Начать</Button>}
                            {whoseTurn == 'waiting' && <Button onClick={() => { send("start"); }} color="suuces" >Ожидаем второго игрока...</Button>}
                        </div>
                    </div>
                    <div className={styles['user-zone__card-grid']}>
                        {userDeck.map((card) => <Card key={card.id} nominal={card.name} suit={card.suit} />)}
                    </div>
                </div>
            </div>
        </div>
    )
}