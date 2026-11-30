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
    const type = "ai"
    const [enemyName, setEnemyName] = useState<undefined | string>(undefined)
    const [enemyRating, setEnemyRating] = useState<undefined | string>(undefined)
    let navigate = useNavigate();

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
            setShowFoundedOverModal(true)
            console.log("Успешное подключение к севреру")
        }
        socket.onclose = () => {
            console.log("Соединение разорвано")
            setShowFoundedOverModal(false)
        }
        socket.onmessage = (message) => {
            const parseMessage = JSON.parse(message.data)
            console.log(parseMessage)
            if (parseMessage.whoseTurn) {
                setWhoseTurn(parseMessage.whoseTurn)
            }
            if (parseMessage.info) {
                if (parseMessage.info === "game over") {
                    navigate("/")
                }
            }
            if (parseMessage.enemyName) {
                console.log(parseMessage.enemyName)
                setEnemyName(parseMessage.enemyName)
                if (parseMessage.enemyRating) {
                    setEnemyRating(parseMessage.enemyRating)
                }
            }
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
            socket.close();
        }

    }, [])
    const send = useCallback((data: "take" | "pass" | "start") => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            console.log(wsRef.current)
            wsRef.current.send(JSON.stringify({ event: data }))
        }
    }, [])

    function startGame() {
        clearRevealTimers()
        setUserDeck([])
        setEnemyCards([])
        setActiveRevealCard(null)
        setIsGameFinished(false)
        setMessage('')
        setShowModal(false)
        setWhoseTurn('start')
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
                <Button onClick={startGame}>Начать заново</Button>
                <Button to="/rules">Правила</Button>
            </GameOverModal>
            <LoadingOverModal show={showFoundedOverModal} message='Запускаем нейросеть'/>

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