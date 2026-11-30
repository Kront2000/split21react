import { useState } from "react"
import style from "./DateRow.module.css"
import ArrowDropDown from "../../icons/ArrowDropDown"
import { Game } from "@/src/pages/History/History"
import HistoryWidget from "../HistoryWidget/HistoryWidget"

interface Props {
    games: Game[]
}

export default function DateRow({ games }: Props) {

    const months = new Map<number, string>([
        [1, "Январь"],
        [2, "Февраль"],
        [3, "Март"],
        [4, "Апрель"],
        [5, "Май"],
        [6, "Июнь"],
        [7, "Июль"],
        [8, "Август"],
        [9, "Сентябрь"],
        [10, "Октябрь"],
        [11, "Ноябрь"],
        [12, "Декабрь"],
    ]);

    const [isOpen, setIsOpen] = useState(false)

    async function handleWidgetOpen() {
        console.log("click")
        setIsOpen(prev => !prev)
    }

    return <div  className={style.wrapper}>
        <div className={style.row} onClick={() => handleWidgetOpen()}>
            <div className={style["row__date"]}>
                <p className={style.text}>{games[0].ended_at?.getDate()}</p>
                {games[0].ended_at && <p className={style.text}>{months.get(games[0].ended_at.getMonth() + 1)}</p>}
                {games[0].ended_at?.getFullYear() !== new Date().getFullYear() && <p className={style.text}>{games[0].ended_at?.getFullYear()}</p>}
            </div>
            <ArrowDropDown style={{ rotate: isOpen ? "180deg" : "0deg" }} />
        </div>
        <div className={style["dropdown"] + " " + (isOpen ? " " : style.close)}>
            <div className={style['dropdown-inner']}>
                {games.map((game, index) =>
                    game.ended_at && <HistoryWidget
                        key={index}
                        id={game.id}
                        type={game.game_type}
                        result={game.result}
                        date={game.ended_at}
                        player1Name={game.player1_id?.login}
                        player2Name={game.player2_id?.login}
                    />
                )}
            </div>
        </div>
    </div>
}