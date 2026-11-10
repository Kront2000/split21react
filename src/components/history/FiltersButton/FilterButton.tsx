import style from "./FiltersButton.module.css"

interface Props {
    state: boolean,
    setState: React.Dispatch<React.SetStateAction<boolean>>,
    name: string
}

export default function FiltersButton({state, setState, name}: Props){

    function handleClick(event: any){
        event.preventDefault()
        setState(prev => !prev)
    }

    return <button onClick={handleClick} className={style.button + " " +  (state ? style.active : " ")}>{name}</button>
}