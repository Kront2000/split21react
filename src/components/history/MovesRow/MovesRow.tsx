import style from './MovesRow.module.css'

interface Props {
    date: Date,
    login: string,
    card: string,
    score: number,

}

export default function MovesRow({date, login, card, score}: Props){
    return <div className={style.row}>
        <div className={style["left-path"]}>
            <p className={style.text}>{date.getHours() + ":" + date.getMinutes()}</p>
            <p className={style.text}>{login}</p>
            <p className={style.text}>{card}</p>
        </div>
        <p className={style.text}>{score}</p>
    </div>
}