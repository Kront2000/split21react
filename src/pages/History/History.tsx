import HistoryWidget from "@/src/components/history/HistoryWidget/HistoryWidget"
import styles from "./History.module.css"
import { useEffect, useState } from "react"
import * as cookie from '@/src/utils/cookie'
import { API_BASE_URL } from '@/src/utils/serverUrl'
import useToast from '@/src/stores/toast'
import Loader from "@/src/components/shared/Loader/Loader"
import DateRow from "@/src/components/history/DateRow/DateRow"
import Button from "@/src/components/shared/Button/Button"
import Filters from "@/src/components/icons/Filters"
import FiltersModal from "@/src/components/history/FiltersModal/FiltersModal"

export interface Game {
    id: number,
    game_type: "pvp" | "ai",
    status: "finished" | "abandoned" | "in_progress",
    ended_at: null | Date,
    player1_id?: {
        login: string
    } | null
    player2_id?: {
        login: string
    } | null,
    winner_id?: {
        login: string
    } | null,
    result: "win" | "defeat" | "draw"

}

interface UserData {
    id: number
    login: string
    score: number
}

type GamesByDate = Map<string, Game[]>

export interface Filters {
    type?: undefined | "ai" | "pvp"
    result?: undefined | "win" | "defeat" | "draw"
    from?: string
    to?: string
}

export default function Hsitory() {

    const toast = useToast().add

    async function fetchUserData(filters: Filters) {
        setresultJSX(undefined)
        if (cookie.getCookie("accessToken")) {
            const user = await fetch(API_BASE_URL + "/user", {
                credentials: "include"
            })
            if (user.ok) {
                const body = JSON.parse(await user.text()) as UserData
                const url = new URL(API_BASE_URL + "/stories/games-of-player/" + body.id)
                if(filters.type){
                    url.searchParams.set("type", filters.type)
                }
                if(filters.result){
                    url.searchParams.set("result", filters.result)
                }
                if(filters.to){
                    url.searchParams.set("to", filters.to)
                }
                if(filters.from){
                    url.searchParams.set("from", filters.from)
                }
                const data = await fetch(url)
                console.log(url)
                console.log(data)
                console.log(filters)
                const history = JSON.parse(await data.text())
                const games: Game[] = history.map((game: any) => ({
                    ...game,
                    result: game.winner_id?.login === "Ничья"
                        ? "draw"
                        : game.winner_id?.login === body.login
                            ? "win"
                            : "defeat",
                    ended_at: game.ended_at ? new Date(game.ended_at) : null,
                }))
                const map: GamesByDate = new Map()
                games.map((game) => {
                    if (game.ended_at) {
                        const prev = map.get(game.ended_at.getDate() + " " + game.ended_at.getMonth() + " " + game.ended_at.getFullYear())
                        if (prev) {
                            prev.push(game)
                        } else {
                            map.set(game.ended_at.getDate() + " " + game.ended_at.getMonth() + " " + game.ended_at.getFullYear(), [game])
                        }
                    }
                })
                console.log(map)
                const resultJSX: React.JSX.Element[] = []
                for (let date of map) {
                    resultJSX.push(<DateRow games={date[1]} key={date[0]} />)
                }
                setresultJSX(resultJSX)
            } else {
                toast(await user.text(), "error")
            }
        }
    }

    const [resultJSX, setresultJSX] = useState<undefined | React.JSX.Element[]>()
    const [filtersIsOpne, setFiltersIsOpen] = useState(false)
    const [filters, setFilters] = useState<Filters>({})

    useEffect(() => {
        fetchUserData(filters)
    }, [filters])


    return (<>
        <div onClick={() => {setFiltersIsOpen(false)}} className={styles.overlay + " " + (filtersIsOpne ? ' ' : styles.close)}></div>
        <FiltersModal setIsOpen={setFiltersIsOpen} setFilter={setFilters} isOpen={filtersIsOpne} />
        <div className={styles.board}>
            <p className={styles.title}>История игр</p>
            <Button onClick={() => {setFiltersIsOpen(true)}} afterIcon={<Filters />} fit={true}>Фильтры</Button>

            {!resultJSX && <Loader />}

            <div className={styles.wrapper}>
                <div className={styles["scrollable-list"]}>
                    {
                        resultJSX && resultJSX
                    }
                </div>
            </div>
        </div>
        </>
    )
}