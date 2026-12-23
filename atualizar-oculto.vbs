' Roda "Atualizar do GitHub.bat" sem abrir janela (usado pelo Agendador de Tarefas).
Set fso = CreateObject("Scripting.FileSystemObject")
pasta = fso.GetParentFolderName(WScript.ScriptFullName)
q = Chr(34)
CreateObject("WScript.Shell").Run "cmd /c " & q & q & pasta & "\Atualizar do GitHub.bat" & q & q, 0, False
