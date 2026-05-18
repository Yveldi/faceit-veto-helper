import React from 'react'
import './Button.css'

export default function Button(props) {
    return (
        <button disabled={props.isPending} className="viq-button">{props.children}</button>
    )
}
