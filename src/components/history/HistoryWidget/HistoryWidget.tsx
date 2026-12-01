import { useState } from "react"
import Defeat from "../../icons/Defeat"
import style from "./HistoryWidget.module.css"
import DropDown from "../../icons/DropDown"
import MovesRow from "../MovesRow/MovesRow"
import Loader from "../../shared/Loader/Loader"
import Victory from "../../icons/Victory"
import { API_BASE_URL } from '@/src/utils/serverUrl'

const mapText = new Map([["win", "Победа"], ["defeat", "Поражение"], ["draw", "Ничья"]])

interface Props {
    date: Date
    type: string,
    result: "win" | "defeat" | "draw",
    player1Name: string | null | undefined,
    player2Name: string | null | undefined,
    id: number
}

interface Game {
    id: number,
    game_moves: GameMoves[]

}

interface GameMoves {
    id: number,
    step_number: number,
    action: "take" | "pass",
    card_drawn: string,
    point_after_move: number,
    created_at: Date,
    login: string
}

export default function HistoryWidget({ id, date, type, result, player1Name, player2Name }: Props) {

    const [isOpen, setIsOpen] = useState(false)
    const [movesIsOpen, setMovesIsOpen] = useState(false)
    const [gameInfo, setGameInfo] = useState<GameMoves[] | undefined>()

    async function handleWidgetOpen() {
        setIsOpen(prev => !prev)
        if (!gameInfo) {
            const data = await fetch(API_BASE_URL + "/stories/game-moves/" + id)
            const movesRaw = JSON.parse(await data.text())
            const moves: GameMoves[] = movesRaw.map((move: any) => ({
                ...move,
                created_at: new Date(move.created_at),
                card_drawn: move.action == "take" ? move.card_drawn : "Пасс",
                login: !move.player_id ? (type == "ai" ? "ИИ" : "Гость") : move.player_id.login
            }))
            setGameInfo(moves)
        }
    }

    function handleMovesOpen(event: any) {
        console.log(movesIsOpen)
        setMovesIsOpen(prev => !prev)
        event.stopPropagation()
    }

    return <div onClick={() => handleWidgetOpen()} className={style.widget}>
        <div className={style["flex-between"]}>
            <div className={style["flex"]}>
                <p className={style.text}>{date.getHours() + ":" + date.getMinutes()}</p>
                <p className={style.text}>{type}</p>
            </div>
            <div className={style["flex"]}>
                {result == "win" && <Victory className={style["icon--mini"]} />}
                {result == "defeat" && <Defeat className={style["icon--mini"]} />}
                <p className={style.text}>{mapText.get(result)}</p>
            </div>
        </div>

        <div className={style["bottom"] + " " + (!isOpen ? style.close : " ")}>
            <div className={style["bottom-inner"]}>

                {!gameInfo && <Loader />}

                {gameInfo && <><div style={{ gap: "70px", marginLeft: "20px" }} className={style["flex"]}>
                    {result == "win" && <Victory className={style["icon"]} />}
                    {result == "defeat" && <Defeat className={style["icon"]} />}
                    <div className={style.names}>
                        <div className={style["flex"]}>
                            <p className={style.text}>{player1Name ?? (type === "ai" ? "Игрок" : "Гость")}</p>
                        </div>

                        <p className={style.text}>vs</p>

                        <div className={style["flex"]}>
                            <p className={style.text}>{player2Name ?? (type === "ai" ? "ИИ" : "Гость")}</p>
                        </div>
                    </div>
                </div>

                <div className={style["moves"] + " " + (!movesIsOpen ? style.close : " ")}>
                    <div className={style["moves-inner"]}>
                        {gameInfo && gameInfo.map((move, index) => 
                            <MovesRow card={move.card_drawn} date={move.created_at} login={move.login} score={move.point_after_move} key={index} />
                        )}
                    </div>
                </div>

                <button onClick={handleMovesOpen} className={style.button}>
                    <p className={style["button-text"]}>Ходы</p>
                    <DropDown style={{ rotate: movesIsOpen ? "180deg" : "0deg" }} className={style["button-icon"]} />
                </button></>}
            </div>
        </div>
    </div>

}