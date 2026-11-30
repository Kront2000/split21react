import { ChangeEvent, useState } from "react"
import style from "./FiltersModal.module.css"
import FiltersButton from "../FiltersButton/FilterButton"
import { Filters } from "@/src/pages/History/History"


interface Props {
    isOpen: boolean
    setIsOpen: React.Dispatch<React.SetStateAction<boolean>>
    setFilter: React.Dispatch<React.SetStateAction<Filters>>
}

export default function FiltersModal({ isOpen, setFilter, setIsOpen }: Props) {

    function handleSubmit(event: any) {
        event.preventDefault()
        const filter: Filters = {}

        if (isAiType && !isPVPType) {
            filter.type = "ai"
        } else if (!isAiType && isPVPType) {
            filter.type = "pvp"
        }

        if (isWinResult && !isDefeatResult) {
            filter.result = "win"
            console.log("сработало")
        } else if (!isWinResult && isDefeatResult) {
            filter.result = "defeat"
            console.log("сработало")
        }

        if(fromValue){
            filter.from = fromValue
        }
        if(toValue){
            filter.to = toValue
        }

        setFilter(filter)
        setIsOpen(false)
        console.log(isAiType + " " + isPVPType + " " + isWinResult + " " + isDefeatResult + " Из модалки")
        console.log(filter)
    }

    const [isAiType, setIsAiType] = useState(true)
    const [isPVPType, setIsPVPType] = useState(true)
    const [isWinResult, setIsWinResult] = useState(true)
    const [isDefeatResult, setIsDefeatResult] = useState(true)
    const [fromValue, setFromValue] = useState<string | undefined>()
    const [toValue, setToValue] = useState<string | undefined>()

    function handleChangeFrom(event: any) {
        setFromValue(event.target.value)
    }
    function handleChangeTo(event: any) {
        console.log(event.target.value)
        setToValue(event.target.value)
    }

    return <form className={style.filters + " " + (isOpen ? " " : style.close)}>
        <p className={style.text}>Фильтры</p>
        <div className={style["form-container"]}>
            <div className={style["input-block"]}>
                <p className={style.text}>Тип игры:</p>
                <div className={style.flex}>
                    <FiltersButton name={"ai"} setState={setIsAiType} state={isAiType} />
                    <FiltersButton name={"pvp"} setState={setIsPVPType} state={isPVPType} />
                </div>
            </div>

            <div className={style["input-block"]}>
                <p className={style.text}>Результат игры</p>
                <div className={style.flex}>
                    <FiltersButton name={"Победа"} setState={setIsWinResult} state={isWinResult} />
                    <FiltersButton name={"Поражение"} setState={setIsDefeatResult} state={isDefeatResult} />
                </div>
            </div>


            <div className={style.flex}>
                <div className={style["input-block"]}>
                    <p className={style.text}>От:</p>
                    <input onChange={handleChangeFrom} type="date" name="" id="" />
                </div>
                <div className={style["input-block"]}>
                    <p className={style.text}>До:</p>
                    <input onChange={handleChangeTo} type="date" name="" id="" />
                </div>
            </div>

        </div>
        <input onClick={handleSubmit} className={style.submit} type="submit" value="Найти" />
    </form>
}
