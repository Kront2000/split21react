import { FormEvent, useCallback, useEffect, useState } from "react"
import Button from "@/src/components/shared/Button/Button"
import Loader from "@/src/components/shared/Loader/Loader"
import DateRow from "@/src/components/history/DateRow/DateRow"
import useToast from "@/src/stores/toast"
import { API_BASE_URL } from "@/src/utils/serverUrl"
import type { Game } from "@/src/pages/History/History"
import styles from "./Admin.module.css"

interface AdminUser {
    id: number
    login: string
    role: "player" | "admin"
    is_banned: boolean
    banned_until: string | null
}

interface AdminGame extends Omit<Game, "ended_at" | "result" | "winner_id"> {
    ended_at: string | null
    winner_id?: { id?: number; login: string } | null
}

interface Report {
    id: number
    reason: string
    status: "pending" | "dismissed" | "banned"
    created_at: string
    reporter: { id: number; login: string }
    reported: { id: number; login: string; is_banned: boolean }
    game: { id: number; started_at: string }
}

const serverUrl = API_BASE_URL

export default function Admin() {
    const toast = useToast().add
    const [isAdmin, setIsAdmin] = useState<boolean | undefined>()
    const [search, setSearch] = useState("")
    const [users, setUsers] = useState<AdminUser[]>([])
    const [selectedUser, setSelectedUser] = useState<AdminUser>()
    const [gamesByDate, setGamesByDate] = useState<Game[][]>()
    const [reports, setReports] = useState<Report[]>([])
    const [banDuration, setBanDuration] = useState("24")
    const [banUnit, setBanUnit] = useState<"minutes" | "hours" | "days">("hours")
    const [permanentBan, setPermanentBan] = useState(false)

    useEffect(() => {
        async function checkAccess() {
            try {
                const response = await fetch(`${serverUrl}/user`, { credentials: "include" })
                if (!response.ok) {
                    setIsAdmin(false)
                    return
                }
                const user = await response.json()
                setIsAdmin(user.role === "admin")
            } catch {
                setIsAdmin(false)
                toast("Не удалось проверить доступ к админке.", "error")
            }
        }
        checkAccess()
    }, [toast])

    const loadUsers = useCallback(async (query: string) => {
        try {
            const url = new URL(`${serverUrl}/admin/users`)
            if (query.trim()) url.searchParams.set("search", query.trim())
            const response = await fetch(url, { credentials: "include" })
            if (!response.ok) {
                toast(await response.text(), "error")
                return
            }
            setUsers(await response.json())
        } catch {
            toast("Не удалось загрузить игроков.", "error")
        }
    }, [toast])

    const loadReports = useCallback(async () => {
        try {
            const response = await fetch(`${serverUrl}/admin/reports`, { credentials: "include" })
            if (!response.ok) {
                toast(await response.text(), "error")
                return
            }
            setReports(await response.json())
        } catch {
            toast("Не удалось загрузить жалобы.", "error")
        }
    }, [toast])

    useEffect(() => {
        if (isAdmin) {
            void loadUsers("")
            void loadReports()
        }
    }, [isAdmin, loadUsers, loadReports])

    async function searchPlayers(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setSelectedUser(undefined)
        setGamesByDate(undefined)
        await loadUsers(search)
    }

    async function selectPlayer(user: AdminUser) {
        setSelectedUser(user)
        setGamesByDate(undefined)
        try {
            const response = await fetch(`${serverUrl}/admin/users/${user.id}/games`, { credentials: "include" })
            if (!response.ok) {
                toast(await response.text(), "error")
                setGamesByDate([])
                return
            }
            const records = await response.json() as AdminGame[]
            const playerGames: Game[] = records.map((game) => ({
                ...game,
                ended_at: game.ended_at ? new Date(game.ended_at) : null,
                result: game.winner_id?.login === "Ничья"
                    ? "draw"
                    : game.winner_id?.id === user.id || game.winner_id?.login === user.login
                        ? "win"
                        : "defeat"
            }))
            const groupedGames = new Map<string, Game[]>()
            for (const game of playerGames) {
                if (!game.ended_at) continue
                const dateKey = `${game.ended_at.getDate()} ${game.ended_at.getMonth()} ${game.ended_at.getFullYear()}`
                const gamesForDate = groupedGames.get(dateKey)
                if (gamesForDate) {
                    gamesForDate.push(game)
                } else {
                    groupedGames.set(dateKey, [game])
                }
            }
            setGamesByDate([...groupedGames.values()])
        } catch {
            toast("Не удалось загрузить игры игрока.", "error")
            setGamesByDate([])
        }
    }

    function getDurationMinutes(): number | null | undefined {
        if (permanentBan) return null
        const amount = Number(banDuration)
        const minutesPerUnit = { minutes: 1, hours: 60, days: 1440 }[banUnit]
        const durationMinutes = amount * minutesPerUnit
        return Number.isSafeInteger(durationMinutes) && durationMinutes > 0
            ? durationMinutes
            : undefined
    }

    async function handleReport(report: Report, action: "ban" | "dismiss") {
        const durationMinutes = action === "ban" ? getDurationMinutes() : null
        if (durationMinutes === undefined) {
            toast("Укажите положительный срок бана.", "error")
            return
        }
        try {
            const response = await fetch(`${serverUrl}/admin/reports/${report.id}`, {
                method: "PATCH",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action, durationMinutes })
            })
            if (!response.ok) {
                toast(await response.text(), "error")
                return
            }
            toast(action === "ban" ? `Игрок ${report.reported.login} забанен.` : "Жалоба отклонена.", "success")
            await Promise.all([loadReports(), loadUsers(search)])
            if (action === "ban") {
                const bannedUntil = durationMinutes === null
                    ? null
                    : new Date(Date.now() + durationMinutes * 60_000).toISOString()
                setUsers((currentUsers) => currentUsers.map((user) => user.id === report.reported.id
                    ? { ...user, is_banned: true, banned_until: bannedUntil }
                    : user))
                if (selectedUser?.id === report.reported.id) {
                    setSelectedUser({ ...selectedUser, is_banned: true, banned_until: bannedUntil })
                }
            }
        } catch {
            toast("Не удалось обработать жалобу.", "error")
        }
    }

    async function changePlayerBan(banned: boolean) {
        if (!selectedUser) return
        const durationMinutes = banned ? getDurationMinutes() : null
        if (durationMinutes === undefined) {
            toast("Укажите положительный срок бана.", "error")
            return
        }
        try {
            const response = await fetch(`${serverUrl}/admin/users/${selectedUser.id}/ban`, {
                method: "PATCH",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ banned, durationMinutes })
            })
            if (!response.ok) {
                toast(await response.text(), "error")
                return
            }
            const result = await response.json() as { banned_until: string | null }
            const updatedUser = {
                ...selectedUser,
                is_banned: banned,
                banned_until: result.banned_until
            }
            setSelectedUser(updatedUser)
            setUsers((currentUsers) => currentUsers.map((user) => user.id === updatedUser.id ? updatedUser : user))
            toast(banned ? `Игрок ${updatedUser.login} забанен.` : `Игрок ${updatedUser.login} разблокирован.`, "success")
        } catch {
            toast("Не удалось изменить блокировку игрока.", "error")
        }
    }

    if (isAdmin === undefined) {
        return <div className={styles.main}><Loader /></div>
    }
    if (!isAdmin) {
        return <div className={styles.main}><p className={styles.title}>Доступ только для администратора</p></div>
    }

    return (
        <main className={styles.main}>
            <h1 className={styles.title}>Панель администратора</h1>

            <section className={styles.section}>
                <h2 className={styles.subtitle}>Жалобы игроков</h2>
                <div className={styles.banSettings}>
                    <p className={styles.text}>Срок применяется к блокировке игрока и бану из жалобы.</p>
                    <label className={styles.durationField}>
                        <span>Срок бана</span>
                        <input
                            type="number"
                            min="1"
                            step="1"
                            value={banDuration}
                            onChange={(event) => setBanDuration(event.target.value)}
                            disabled={permanentBan}
                        />
                    </label>
                    <select
                        value={banUnit}
                        onChange={(event) => setBanUnit(event.target.value as "minutes" | "hours" | "days")}
                        disabled={permanentBan}
                        aria-label="Единицы срока бана"
                    >
                        <option value="minutes">минут</option>
                        <option value="hours">часов</option>
                        <option value="days">дней</option>
                    </select>
                    <label className={styles.permanent}>
                        <input
                            type="checkbox"
                            checked={permanentBan}
                            onChange={(event) => setPermanentBan(event.target.checked)}
                        />
                        Бессрочно
                    </label>
                </div>
                {reports.length === 0 && <p className={styles.text}>Новых жалоб нет.</p>}
                <div className={styles.list}>
                    {reports.map((report) => (
                        <article className={styles.report} key={report.id}>
                            <div className={styles.report__header}>
                                <strong>{report.reported.login}</strong>
                                <span>{new Date(report.created_at).toLocaleString("ru-RU")}</span>
                            </div>
                            <p className={styles.text}>От игрока: {report.reporter.login}</p>
                            <p className={styles.text}>Игра №{report.game.id}</p>
                            <p className={styles.reason}>{report.reason}</p>
                            {report.status === "pending" ? (
                                <div className={styles.actions}>
                                    <Button color="error" onClick={() => handleReport(report, "ban")}>Забанить</Button>
                                    <Button onClick={() => handleReport(report, "dismiss")}>Отклонить</Button>
                                </div>
                            ) : (
                                <p className={styles.text}>{report.status === "banned" ? "Игрок забанен" : "Жалоба отклонена"}</p>
                            )}
                        </article>
                    ))}
                </div>
            </section>

            <section className={styles.section}>
                <h2 className={styles.subtitle}>Поиск игрока и история игр</h2>
                <form className={styles.search} onSubmit={searchPlayers}>
                    <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Ник игрока"
                        aria-label="Ник игрока"
                    />
                    <Button type="submit">Найти</Button>
                </form>
                <div className={styles.users}>
                    {users.map((user) => (
                        <button
                            className={`${styles.user} ${selectedUser?.id === user.id ? styles["user--active"] : ""}`}
                            key={user.id}
                            onClick={() => selectPlayer(user)}
                        >
                            {user.login}{user.is_banned ? " · забанен" : ""}
                        </button>
                    ))}
                    {users.length === 0 && search.trim() && (
                        <p className={styles.text}>Игроки с таким ником не найдены.</p>
                    )}
                </div>
                {selectedUser && (
                    <div className={styles.games}>
                        <h3 className={styles.subtitle}>
                            Игры игрока {selectedUser.login}{selectedUser.is_banned ? " (забанен)" : ""}
                        </h3>
                        {selectedUser.is_banned && selectedUser.banned_until && (
                            <p className={styles.text}>Заблокирован до {new Date(selectedUser.banned_until).toLocaleString("ru-RU")}</p>
                        )}
                        <div className={styles.actions}>
                            <Button color="error" onClick={() => changePlayerBan(true)}>
                                {selectedUser.is_banned ? "Изменить срок бана" : "Заблокировать игрока"}
                            </Button>
                            {selectedUser.is_banned && (
                                <Button color="succes" onClick={() => changePlayerBan(false)}>Разблокировать</Button>
                            )}
                        </div>
                        {gamesByDate === undefined ? <Loader /> : gamesByDate.length === 0 ? (
                            <p className={styles.text}>Игр пока нет.</p>
                        ) : gamesByDate.map((dailyGames, index) => (
                            <DateRow
                                key={`${selectedUser.id}-${dailyGames[0].ended_at?.getTime() ?? index}`}
                                games={dailyGames}
                            />
                        ))}
                    </div>
                )}
            </section>
        </main>
    )
}
